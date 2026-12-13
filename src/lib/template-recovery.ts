import { validPageData } from "./blocks";
import { recoveryPrefix } from "./editor-recovery";
import type { PageTemplate } from "./page-templates";
export type TemplateDraft = Pick<PageTemplate, "name" | "content">;
export type TemplateRecovery = {
  schemaVersion: "template-1";
  accountId: string;
  templateId: string;
  version: number;
  base: TemplateDraft;
  draft: TemplateDraft;
};
export const templateRecoveryPrefix = (accountId: string, templateId: string) =>
  recoveryPrefix(accountId) + "template:" + templateId + ":";

export function parseTemplateRecovery(
  raw: string | null,
  accountId: string,
  templateId: string,
): TemplateRecovery | null {
  try {
    if (!raw || raw.length > 1000000) return null;
    const record = JSON.parse(raw);
    return record.schemaVersion === "template-1" &&
      record.accountId === accountId &&
      record.templateId === templateId &&
      Number.isSafeInteger(record.version) &&
      record.version > 0 &&
      [record.base, record.draft].every(
        (draft) =>
          draft &&
          typeof draft.name === "string" &&
          draft.name.length <= 200 &&
          validPageData(draft.content, { allowIncomplete: true }),
      )
      ? record
      : null;
  } catch {
    return null;
  }
}
