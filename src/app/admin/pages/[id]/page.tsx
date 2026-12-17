import type { Metadata } from "next";
import { cache } from "react";
import { notFound } from "next/navigation";
import { requireAdministrator } from "@/lib/server/auth";
import { getVisiblePage } from "@/lib/server/pages";
import { PageEditor } from "@/components/page-editor";
import {
  pageListHref,
  readPageListQuery,
  type PageSearchParams,
} from "@/lib/page-list";
type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<PageSearchParams>;
};

const loadPage = cache(async (id: string) => {
  const administrator = await requireAdministrator();
  const page = await getVisiblePage(id, administrator);
  if (!page) notFound();
  return { page, administrator };
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { page } = await loadPage((await params).id);
  return { title: page.title + " · Page editor" };
}

export default async function PageEditorRoute({ params, searchParams }: Props) {
  const { page, administrator } = await loadPage((await params).id);
  const list = readPageListQuery(await searchParams);
  return (
    <PageEditor
      key={administrator.id + ":" + page.id}
      page={page}
      accountId={administrator.id}
      pagesHref={pageListHref("/admin/pages", list.page, list)}
    />
  );
}
