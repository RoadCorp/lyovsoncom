import { notFound } from "next/navigation";
import { Suspense } from "react";
import { GridCardUser } from "@/components/grid";
import { ProfileSkeleton } from "@/components/grid/skeleton/profile-skeleton";
import { getLyovsonProfile } from "@/utilities/get-lyovson-profile";
import { getLyovsonStaticParams } from "./_utilities/static-params";

interface LayoutProps {
  children: React.ReactNode;
  params: Promise<{ lyovson: string }>;
}

export async function generateStaticParams() {
  return getLyovsonStaticParams();
}

async function AuthorLayout({ children, params }: LayoutProps) {
  const { lyovson: username } = await params;

  const lyovson = await getLyovsonProfile(username);

  if (!lyovson) {
    return notFound();
  }

  // The profile's voice is set on its card and bio, not on the listings.
  return (
    <>
      <GridCardUser user={lyovson} />
      {children}
    </>
  );
}

export default function Layout(props: LayoutProps) {
  return (
    // The fallback must not render children too: the page would then be in
    // the HTML twice (two H1s and every card doubled for crawlers).
    <Suspense fallback={<ProfileSkeleton />}>
      <AuthorLayout {...props} />
    </Suspense>
  );
}
