import { redirect } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import NavBar from "@/components/NavBar";
import ResolutaForm from "@/components/ResolutaForm";

export const metadata = { title: "Resoluta" };

export default async function ResolutaPage() {
  const { userId } = await auth();
  if (!userId) redirect("/");

  return (
    <>
      <NavBar active="resoluta" />
      <main className="mx-auto max-w-3xl px-4 py-6 sm:px-6 sm:py-10">
        <ResolutaForm />
      </main>
    </>
  );
}
