import { test, expect } from './fixtures';

test.describe('Certifications', () => {
  test('should navigate to certifications list', async ({ page }) => {
    await page.goto('/dashboard');

    await page.getByRole('button', { name: 'Cambiar sitios o aplicaciones' }).click();
    await page.getByRole('button', { name: /Certificaciones GTI/ }).click();
    
    await expect(page).toHaveURL(/\/certifications$/);
    await expect(page.getByRole('heading', { name: 'Certificaciones QA' })).toBeVisible();
  });

  test('should show certifications page', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/certifications');
    
    await expect(page.getByRole('heading', { name: 'Certificaciones QA' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Nueva certificación' })).toBeVisible();
    await expect(page.getByPlaceholder('Buscar por nombre o código...')).toBeVisible();
    await expect(page.getByRole('combobox')).toHaveValue('');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  });

  test('should navigate to create certification', async ({ page }) => {
    await page.goto('/certifications');
    
    await page.getByRole('button', { name: 'Nueva certificación' }).click();
    
    await expect(page).toHaveURL(/\/certifications\/new$/);
    await expect(page.getByRole('heading', { name: 'Nueva Certificación' })).toBeVisible();
    await expect(page.getByPlaceholder('Ej: REQ-2024-001')).toBeVisible();
    await expect(page.getByRole('group', { name: 'Asignación inicial' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Asignarme a mí' })).toBeVisible();
  });

  test('should show official formats page', async ({ page }) => {
    await page.goto('/formats');
    
    await expect(page).toHaveURL(/\/formats$/);
    await expect(page.getByRole('heading', { name: 'Formatos oficiales' })).toBeVisible();
    await expect(page.getByRole('button', { name: /FOR-1/ })).toBeVisible();
    await expect(page.getByRole('button', { name: /FOR-2/ })).toBeVisible();
  });

  test('should provide a defect matrix by default for entity requests', async ({ page }) => {
    await page.goto('/certifications');

    const certification = await page.evaluate(async () => {
      const token = window.localStorage.getItem('gti-auth-token');
      const response = await fetch('/api/gti/certifications', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          codigo_requerimiento: `E2E-MATRIZ-${Date.now()}`,
          nombre: 'Solicitud entidad con matriz',
          tipo: 'solicitud_entidad',
          solicitante: 'Entidad participante',
          responsable_funcional: 'Responsable E2E',
        }),
      });

      if (!response.ok) throw new Error(`No se pudo crear la certificacion: ${response.status}`);
      return response.json() as Promise<{ id: number }>;
    });

    const testCase = await page.evaluate(async (certificationId) => {
      const token = window.localStorage.getItem('gti-auth-token');
      const response = await fetch('/api/gti/test-cases', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          certification_id: certificationId,
          identificador: 'CP-E2E-MATRIZ-001',
          nombre: 'Caso fallido de entidad',
          estado: 'fallido',
        }),
      });

      if (!response.ok) throw new Error(`No se pudo crear el caso: ${response.status}`);
      return response.json() as Promise<{ id: number }>;
    }, certification.id);

    try {
      await page.goto(`/certifications/${certification.id}/defectos/nuevo`);

      await expect(page.getByRole('heading', { name: 'Reportar defecto' })).toBeVisible();
      await expect(page.getByText(/no se gestiona matriz de defectos/i)).toHaveCount(0);

      await page.goto(`/test-cases/${testCase.id}`);
      await expect(page.getByRole('button', { name: 'Crear defecto', exact: true })).toBeVisible();
    } finally {
      await page.evaluate(async (certificationId) => {
        const token = window.localStorage.getItem('gti-auth-token');
        await fetch(`/api/gti/certifications/${certificationId}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${token}` },
        });
      }, certification.id);
    }
  });

  test('should update a defect status from the certification detail', async ({ page }) => {
    await page.goto('/certifications');

    const certification = await page.evaluate(async () => {
      const token = window.localStorage.getItem('gti-auth-token');
      const response = await fetch('/api/gti/certifications', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          codigo_requerimiento: `E2E-DEFECTO-${Date.now()}`,
          nombre: 'Cambio de estado de defecto E2E',
          tipo: 'requerimiento_interno',
          responsable_funcional: 'Responsable E2E',
        }),
      });

      if (!response.ok) throw new Error(`No se pudo crear la certificacion: ${response.status}`);
      return response.json() as Promise<{ id: number }>;
    });

    try {
      const defect = await page.evaluate(async (certificationId) => {
        const token = window.localStorage.getItem('gti-auth-token');
        const response = await fetch('/api/gti/defects', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            certification_id: certificationId,
            identificador: `BUG-E2E-${Date.now()}`,
            descripcion: 'Defecto para validar cambio de estado',
            estado: 'nuevo',
            clasificacion: 'medio',
          }),
        });

        if (!response.ok) throw new Error(`No se pudo crear el defecto: ${response.status}`);
        return response.json() as Promise<{ id: number; identificador: string }>;
      }, certification.id);

      await page.goto(`/certifications/${certification.id}`);
      await page.getByRole('button', { name: 'Defectos' }).click();

      const defectRow = page.getByTestId(`defect-row-${defect.id}`);
      await expect(defectRow.getByText('Nuevo', { exact: true })).toBeVisible();
      await defectRow.getByRole('button', { name: 'Enviar a revisión' }).click();
      await expect(defectRow.getByText('En revisión', { exact: true })).toBeVisible();
    } finally {
      await page.evaluate(async (certificationId) => {
        const token = window.localStorage.getItem('gti-auth-token');
        await fetch(`/api/gti/certifications/${certificationId}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${token}` },
        });
      }, certification.id);
    }
  });

  test('should close and download a complete certification package', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/certifications');

    const certification = await page.evaluate(async () => {
      const token = window.localStorage.getItem('gti-auth-token');
      const certResponse = await fetch('/api/gti/certifications', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          codigo_requerimiento: `E2E-EXPEDIENTE-${Date.now()}`,
          nombre: 'Certificacion con expediente E2E',
          tipo: 'requerimiento_interno',
          estado: 'pendiente_cierre',
          responsable_funcional: 'Responsable E2E',
          documentacion: [],
        }),
      });
      if (!certResponse.ok) throw new Error(`No se pudo crear la certificacion: ${certResponse.status}`);
      const cert = await certResponse.json() as { id: number };

      const caseResponse = await fetch('/api/gti/test-cases', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          certification_id: cert.id,
          identificador: 'CP-E2E-EXP-001',
          nombre: 'Caso listo para expediente',
          estado: 'completo',
          request: '<request />',
          response: '<response />',
        }),
      });
      if (!caseResponse.ok) throw new Error(`No se pudo crear el caso: ${caseResponse.status}`);
      return cert;
    });

    try {
      await page.goto(`/certifications/${certification.id}`);
      await page.getByRole('button', { name: 'Cerrar certificacion' }).click();

      const exportOption = page.getByRole('checkbox', { name: /Exportar expediente completo/ });
      await expect(exportOption).toBeChecked();
      await expect(page.getByText(/un Word de evidencia por cada caso/)).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);

      const snapshotDownloadPromise = page.waitForEvent('download');
      await page.getByRole('button', { name: 'Descargar copia ahora' }).click();
      const snapshotDownload = await snapshotDownloadPromise;
      expect(snapshotDownload.suggestedFilename()).toBe('EXPEDIENTE_Certificacion con expediente E2E.zip');
      await expect(page.getByRole('heading', { name: 'Cerrar certificacion' })).toBeVisible();

      const statusBeforeClose = await page.evaluate(async (certificationId) => {
        const token = window.localStorage.getItem('gti-auth-token');
        const response = await fetch(`/api/gti/certifications/${certificationId}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        return (await response.json() as { estado: string }).estado;
      }, certification.id);
      expect(statusBeforeClose).toBe('pendiente_cierre');

      const downloadPromise = page.waitForEvent('download');
      await page.getByRole('button', { name: 'Confirmar cierre' }).click();
      const download = await downloadPromise;

      expect(download.suggestedFilename()).toBe('EXPEDIENTE_Certificacion con expediente E2E.zip');
      await expect(page.getByText('Certificada', { exact: true }).first()).toBeVisible();
    } finally {
      await page.evaluate(async (certificationId) => {
        const token = window.localStorage.getItem('gti-auth-token');
        await fetch(`/api/gti/certifications/${certificationId}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${token}` },
        });
      }, certification.id);
    }
  });

  test('should assign a certification while creating it', async ({ page }) => {
    test.setTimeout(60_000);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/certifications');

    const testers = await page.evaluate(async () => {
      const token = window.localStorage.getItem('gti-auth-token');
      const suffix = Date.now();
      const headers = {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      };
      return Promise.all([1, 2].map(async (index) => {
        const userResponse = await fetch('/api/users/', {
          method: 'POST',
          headers,
          body: JSON.stringify({
            username: `e2e_tester_${index}_${suffix}`,
            email: `e2e_tester_${index}_${suffix}@example.com`,
            password: 'E2eTester!123',
            nombre: `Tester Asignable ${index} ${suffix}`,
            rol: 'tester_qa',
          }),
        });
        if (!userResponse.ok) throw new Error(`No se pudo crear el tester: ${userResponse.status}`);
        return userResponse.json() as Promise<{ id: number; username: string; nombre: string }>;
      }));
    });

    let certificationId: number | null = null;
    try {
      await page.goto('/certifications/new');
      const suffix = Date.now();
      await page.getByPlaceholder('Ej: REQ-2024-001').fill(`E2E-ASIGNACION-${suffix}`);
      await page.getByPlaceholder('Ej: Certificación Módulo de Pagos').fill('Certificación asignada al crear');

      const assignment = page.getByRole('group', { name: 'Asignación inicial' });
      for (const tester of testers) {
        await assignment.getByRole('checkbox', { name: new RegExp(tester.nombre) }).check();
      }
      await expect(assignment.getByText('2 testers seleccionados')).toBeVisible();
      await page.getByRole('button', { name: 'Crear certificación' }).click();

      await expect(page).toHaveURL(/\/certifications\/\d+$/);
      certificationId = Number(page.url().match(/\/certifications\/(\d+)$/)?.[1]);
      for (const tester of testers) {
        await expect(page.getByText(tester.nombre, { exact: true }).first()).toBeVisible();
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);

      const assigned = await page.evaluate(async (certificationId) => {
        const token = window.localStorage.getItem('gti-auth-token');
        const response = await fetch(`/api/gti/certifications/${certificationId}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        return response.json() as Promise<{ testerQaIds: number[]; testerQaList: string[]; estado: string }>;
      }, certificationId);
      expect(assigned.testerQaIds).toEqual(testers.map((tester) => tester.id));
      expect(assigned.testerQaList).toEqual(testers.map((tester) => tester.nombre));
      expect(assigned.estado).toBe('tester_qa_asignado');
    } finally {
      await page.evaluate(async ({ certificationId, testerIds }) => {
        const token = window.localStorage.getItem('gti-auth-token');
        const headers = { Authorization: `Bearer ${token}` };
        if (certificationId) {
          await fetch(`/api/gti/certifications/${certificationId}`, { method: 'DELETE', headers });
        }
        await Promise.all(testerIds.map((testerId) => (
          fetch(`/api/users/${testerId}`, { method: 'DELETE', headers })
        )));
      }, { certificationId, testerIds: testers.map((tester) => tester.id) });
    }
  });

  test('should advance through certification cases sequentially', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/certifications');

    const certification = await page.evaluate(async () => {
      const token = window.localStorage.getItem('gti-auth-token');
      const response = await fetch('/api/gti/certifications', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          codigo_requerimiento: `E2E-SECUENCIA-${Date.now()}`,
          nombre: 'Certificacion secuencial E2E',
          tipo: 'requerimiento_interno',
          responsable_funcional: 'Responsable E2E',
        }),
      });

      if (!response.ok) throw new Error(`No se pudo crear la certificacion: ${response.status}`);
      return response.json() as Promise<{ id: number }>;
    });

    try {
      const cases = await page.evaluate(async (certificationId) => {
        const token = window.localStorage.getItem('gti-auth-token');
        const created: Array<{ id: number }> = [];
        const definitions = [
          { identificador: 'CP-E2E-SEQ-001', nombre: 'Primer caso', estado: 'nuevo' },
          { identificador: 'CP-E2E-SEQ-002', nombre: 'Segundo caso', estado: 'nuevo' },
          { identificador: 'CP-E2E-SEQ-003', nombre: 'Caso ya completo', estado: 'completo' },
        ];

        for (const definition of definitions) {
          const response = await fetch('/api/gti/test-cases', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ certification_id: certificationId, ...definition }),
          });
          if (!response.ok) throw new Error(`No se pudo crear el caso: ${response.status}`);
          created.push(await response.json() as { id: number });
        }

        return created;
      }, certification.id);

      await page.goto(`/test-cases/${cases[0].id}`);

      await expect(page.getByText('Caso 1 de 3')).toBeVisible();
      await expect(page.getByRole('button', { name: 'Caso anterior' })).toBeDisabled();
      await expect(page.getByRole('button', { name: 'Completo y siguiente' })).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);

      await page.getByRole('button', { name: 'Completo y siguiente' }).click();

      await expect(page).toHaveURL(new RegExp(`/test-cases/${cases[1].id}$`));
      await expect(page.getByText('Caso 2 de 3')).toBeVisible();

      await page.getByRole('button', { name: 'Falló / Crear defecto' }).click();
      const defectDialog = page.getByRole('dialog', { name: 'Crear defecto desde caso fallido' });
      await expect(defectDialog).toBeVisible();
      await defectDialog.getByLabel('Descripción del defecto *').fill('Respuesta distinta al resultado esperado');
      await defectDialog.getByRole('button', { name: 'Crear defecto', exact: true }).click();

      await expect(page).toHaveURL(new RegExp(`/certifications/${certification.id}$`));
    } finally {
      await page.evaluate(async (certificationId) => {
        const token = window.localStorage.getItem('gti-auth-token');
        await fetch(`/api/gti/certifications/${certificationId}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${token}` },
        });
      }, certification.id);
    }
  });
});
