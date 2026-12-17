import { StorageSettings } from "@/components/storage-settings";
import { requireAdministrator } from "@/lib/server/auth";
import { SettingsBackLink } from "../settings-back-link";
export const metadata = { title: "Storage" };

export default async function StoragePage() {
  await requireAdministrator();
  return (
    <>
      <SettingsBackLink />
      <StorageSettings />
    </>
  );
}
