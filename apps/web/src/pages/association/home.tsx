import { AssociationHomeGuide } from "@/components/association/home-guide";
import { AssociationNotFound } from "@/components/association/not-found";
import { useActiveAssociation } from "@/hooks/use-active-association";

export function AssociationHomePage() {
  const association = useActiveAssociation();

  if (!association) {
    return <AssociationNotFound />;
  }

  return <AssociationHomeGuide association={association} />;
}

export default AssociationHomePage;
