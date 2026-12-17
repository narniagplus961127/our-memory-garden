import Link from "next/link";

export const metadata = { title: "Settings" };

const groups = [
  {
    title: "Website",
    items: [
      {
        title: "Homepage",
        description: "Choose the page that welcomes visitors.",
        path: "homepage",
        action: "Manage homepage",
      },
      {
        title: "Music",
        description: "Choose the soundtrack and starting volume.",
        path: "music",
        action: "Manage music",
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
        action: "View usage & alerts",
      },
      {
        title: "Storage",
        description: "See how much space your photos use.",
        path: "storage",
        action: "View storage usage",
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
        action: "Manage account",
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
          <section key={title} className="settings-card">
            <h2>{title}</h2>
            <div className="admin-settings-links">
              {items.map(({ title, description, path, action }) => (
                <div key={path}>
                  <h3>{title}</h3>
                  <p>{description}</p>
                  <Link href={"/admin/settings/" + path}>
                    {action} <span aria-hidden="true">→</span>
                  </Link>
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
    </>
  );
}
