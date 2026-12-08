import { AssociationNotFound } from "@/components/association/not-found";
import { PageHeader } from "@/components/layout/page-header";
import { useActiveAssociation } from "@/hooks/use-active-association";

export function AssociationProductsPage() {
  const association = useActiveAssociation();

  if (!association) {
    return <AssociationNotFound />;
  }

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Products" />
      <p>{association.name}</p>
    </div>
  );
}

export default AssociationProductsPage;
