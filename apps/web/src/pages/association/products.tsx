import { AssociationNotFound } from "@/components/association/not-found";
import { PageHeader } from "@/components/layout/page-header";
import { useActiveAssociation } from "@/hooks/use-active-association";
import { useAssociationProducts } from "@/hooks/use-association-products";

export function AssociationProductsPage() {
  const association = useActiveAssociation();
  const { products, isLoading, isError } = useAssociationProducts(
    association?.id,
  );

  if (!association) {
    return <AssociationNotFound />;
  }

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Products" />
      {isLoading && <p>Loading products...</p>}
      {isError && <p>Failed to load products.</p>}
      <ul>
        {products.map((product) => (
          <li key={product.id}>{product.title}</li>
        ))}
      </ul>
    </div>
  );
}

export default AssociationProductsPage;
