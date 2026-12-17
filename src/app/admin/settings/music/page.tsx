import { MusicSettings } from "@/components/music-settings";
import { SettingsBackLink } from "../settings-back-link";
export const metadata = { title: "Music" };
export default function MusicSettingsPage() {
  return (
    <>
      <SettingsBackLink />
      <h1>Music</h1>
      <MusicSettings />
    </>
  );
}
