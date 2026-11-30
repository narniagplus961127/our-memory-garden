import { MusicSettings } from "@/components/music-settings";
export const metadata = { title: "Music" };
export default function MusicSettingsPage() {
  return (
    <>
      <p className="eyebrow">Your garden</p>
      <h1>Music</h1>
      <MusicSettings />
    </>
  );
}
