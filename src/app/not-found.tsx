import { NotFoundContent } from "@/components/not-found-content";
import { PublicHeader } from "@/components/brand";
import { GardenFooter } from "@/components/garden-footer";
export default async function NotFound() {
  return (
    <>
      <PublicHeader />
      <NotFoundContent />
      <GardenFooter />
    </>
  );
}
