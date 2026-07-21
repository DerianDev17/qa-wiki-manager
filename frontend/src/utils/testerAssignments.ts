import type { GtiCertification } from "@/types";

export function getCertificationTesterNames(cert: GtiCertification): string[] {
  return Array.from(
    new Set([...(cert.testerQaList || []), cert.testerQA].filter(Boolean)),
  );
}
