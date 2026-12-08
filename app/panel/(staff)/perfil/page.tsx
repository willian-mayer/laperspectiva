import { requireStaff } from "@/lib/server";
import { ProfileForm } from "./profile-form";

export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const staff = await requireStaff();
  const { data: p } = await staff.backend
    .from("profiles")
    .select("id, display_name, bio, avatar_url")
    .eq("id", staff.user.id)
    .single();

  return (
    <>
      <h1>Mi perfil</h1>
      <div className="box" style={{ maxWidth: 620 }}>
        <p className="muted" style={{ marginTop: 0, fontSize: 14 }}>
          Así te verán los lectores en tus notas y en tu página de autor. Email de la cuenta: {staff.user.email}
        </p>
        <ProfileForm id={p!.id} name={p!.display_name} bio={p!.bio ?? ""} avatar={p!.avatar_url ?? ""} />
      </div>
    </>
  );
}
