from io import BytesIO

from openpyxl import load_workbook

from app.models import GtiCertification


def _certification(test_db, *, code="REQ-TIME-001", name="Pagos QR"):
    certification = GtiCertification(
        codigo_requerimiento=code,
        nombre=name,
        tipo="requerimiento_interno",
    )
    test_db.add(certification)
    test_db.commit()
    test_db.refresh(certification)
    return certification


def _manual_payload(**overrides):
    payload = {
        "description": "Ejecución funcional",
        "start_time": "2026-07-20T08:00:00",
        "end_time": "2026-07-20T09:01:02",
        "user": "tester@example.com",
    }
    payload.update(overrides)
    return payload


def test_manual_entry_validates_dates_duration_and_certification(client):
    reversed_dates = client.post(
        "/api/time-entries/manual",
        json=_manual_payload(
            start_time="2026-07-20T10:00:00",
            end_time="2026-07-20T09:00:00",
        ),
    )
    negative_duration = client.post(
        "/api/time-entries/manual",
        json=_manual_payload(duration_seconds=-1),
    )
    missing_certification = client.post(
        "/api/time-entries/manual",
        json=_manual_payload(gti_certification_id=9999),
    )

    assert reversed_dates.status_code == 400
    assert negative_duration.status_code == 400
    assert missing_certification.status_code == 404


def test_timer_lifecycle_prevents_parallel_and_running_mutations(client):
    assert client.get("/api/time-entries/current").status_code == 404
    assert client.post(
        "/api/time-entries/timer/start",
        json={"gti_certification_id": 9999},
    ).status_code == 404

    started = client.post(
        "/api/time-entries/timer/start",
        json={"description": "Prueba exploratoria"},
    )
    assert started.status_code == 201
    entry_id = started.json()["id"]
    assert started.json()["is_running"] is True

    assert client.post(
        "/api/time-entries/timer/start", json={"description": "Duplicado"}
    ).status_code == 400
    assert client.get("/api/time-entries/current").json()["id"] == entry_id
    assert client.put(
        f"/api/time-entries/{entry_id}", json={"description": "No permitido"}
    ).status_code == 400
    assert client.delete(f"/api/time-entries/{entry_id}").status_code == 400

    stopped = client.post("/api/time-entries/timer/stop")
    assert stopped.status_code == 200
    assert stopped.json()["is_running"] is False
    assert stopped.json()["duration_seconds"] >= 0
    assert client.post("/api/time-entries/timer/stop").status_code == 404


def test_manual_entry_crud_enrichment_filters_and_pagination(client, test_db):
    certification = _certification(test_db)
    first = client.post(
        "/api/time-entries/manual",
        json=_manual_payload(gti_certification_id=certification.id),
    )
    second = client.post(
        "/api/time-entries/manual",
        json=_manual_payload(
            description="Regresión",
            start_time="2026-07-21T10:00:00",
            end_time="2026-07-21T10:30:00",
            user="other@example.com",
        ),
    )

    assert first.status_code == 201
    assert first.json()["duration_seconds"] == 3662
    assert first.json()["gti_certification_name"] == "Pagos QR"
    first_id = first.json()["id"]

    fetched = client.get(f"/api/time-entries/{first_id}")
    assert fetched.status_code == 200
    assert fetched.json()["id"] == first_id
    assert client.get("/api/time-entries/9999").status_code == 404

    filtered = client.get(
        "/api/time-entries/",
        params={
            "user": "tester@example.com",
            "from_date": "2026-07-20T00:00:00",
            "to_date": "2026-07-20T23:59:59",
        },
    )
    assert [entry["id"] for entry in filtered.json()] == [first_id]

    paged = client.get("/api/time-entries/", params={"limit": 1, "offset": 1})
    assert paged.status_code == 200
    assert len(paged.json()) == 1
    assert paged.json()[0]["id"] == first_id

    updated = client.put(
        f"/api/time-entries/{first_id}",
        json={"description": "Ejecución actualizada", "duration_seconds": 60},
    )
    assert updated.status_code == 200
    assert updated.json()["description"] == "Ejecución actualizada"
    assert updated.json()["duration_seconds"] == 60
    assert client.put(
        f"/api/time-entries/{first_id}", json={"gti_certification_id": 9999}
    ).status_code == 404
    assert client.put(
        "/api/time-entries/9999", json={"description": "Ausente"}
    ).status_code == 404

    assert client.delete(f"/api/time-entries/{first_id}").status_code == 204
    assert client.delete(f"/api/time-entries/{first_id}").status_code == 404
    assert second.status_code == 201


def test_update_rejects_inconsistent_time_ranges_and_negative_duration(client):
    created = client.post("/api/time-entries/manual", json=_manual_payload())
    entry_id = created.json()["id"]

    negative = client.put(
        f"/api/time-entries/{entry_id}", json={"duration_seconds": -1}
    )
    reversed_dates = client.put(
        f"/api/time-entries/{entry_id}",
        json={
            "start_time": "2026-07-20T11:00:00",
            "end_time": "2026-07-20T10:00:00",
        },
    )

    assert negative.status_code == 400
    assert reversed_dates.status_code == 400


def test_reports_and_exports_use_static_routes(client, test_db):
    certification = _certification(test_db)
    created = client.post(
        "/api/time-entries/manual",
        json=_manual_payload(
            gti_certification_id=certification.id,
            duration_seconds=3662,
        ),
    )
    assert created.status_code == 201

    report = client.get("/api/time-entries/reports/aggregated")
    assert report.status_code == 200
    assert report.json() == {
        "total_seconds": 3662,
        "entries_count": 1,
        "by_certification": [
            {"id": certification.id, "name": "Pagos QR", "total_seconds": 3662}
        ],
        "by_user": [
            {"id": 0, "name": "tester@example.com", "total_seconds": 3662}
        ],
        "by_date": [{"id": 0, "name": "2026-07-20", "total_seconds": 3662}],
    }

    csv_response = client.get("/api/time-entries/export/csv")
    assert csv_response.status_code == 200
    assert csv_response.headers["content-type"].startswith("text/csv")
    assert "Pagos QR" in csv_response.content.decode("utf-8")
    assert "01:01:02" in csv_response.content.decode("utf-8")

    excel_response = client.get("/api/time-entries/export/excel")
    assert excel_response.status_code == 200
    workbook = load_workbook(BytesIO(excel_response.content), read_only=True)
    worksheet = workbook["Time Entries"]
    assert worksheet.cell(row=2, column=2).value == "Pagos QR"
    assert worksheet.cell(row=2, column=8).value == "01:01:02"
    workbook.close()
