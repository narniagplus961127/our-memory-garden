import Link from "next/link";
import {
  Activity,
  ChevronRight,
  HardDrive,
  House,
  Music2,
  UserRound,
} from "lucide-react";

export const metadata = { title: "Settings" };

const groups = [
  {
    title: "Website",
    items: [
      {
        title: "Homepage",
        description: "Choose the page that welcomes visitors.",
        path: "homepage",
        icon: House,
      },
      {
        title: "Music",
        description: "Choose the soundtrack and starting volume.",
        path: "music",
        icon: Music2,
      },
    ],
  },
  {
    title: "Resources",
    items: [
      {
        title: "Usage & alerts",
        description: "See estimated photo traffic and set warning levels.",
        path: "usage",
        icon: Activity,
      },
      {
        title: "Storage",
        description: "See how much space your photos use.",
        path: "storage",
        icon: HardDrive,
      },
    ],
  },
  {
    title: "Account",
    items: [
      {
        title: "Sign-in and access",
        description: "Manage your password and administrator invitations.",
        path: "account",
        icon: UserRound,
      },
    ],
  },
];

export default function SettingsPage() {
  return (
    <>
      <h1>Settings</h1>
      <div className="admin-settings-grid">
        {groups.map(({ title, items }) => (
          <section key={title} className="admin-settings-group">
            <h2>{title}</h2>
            <ul className="admin-settings-links">
              {items.map(({ title, description, path, icon: Icon }) => (
                <li key={path}>
                  <Link
                    className="admin-settings-link"
                    href={"/admin/settings/" + path}
                    aria-labelledby={"settings-" + path}
                    aria-describedby={"settings-" + path + "-description"}
                  >
                    <span className="admin-settings-icon" aria-hidden="true">
                      <Icon size={18} />
                    </span>
                    <div>
                      <h3 id={"settings-" + path}>{title}</h3>
                      <p id={"settings-" + path + "-description"}>
                        {description}
                      </p>
                    </div>
                    <ChevronRight
                      size={18}
                      aria-hidden="true"
                      className="admin-settings-chevron"
                    />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
}
