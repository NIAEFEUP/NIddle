import { Briefcase, Calendar, Mail, Smartphone } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import type { Association } from "@/hooks/use-auth";
import { cn } from "@/lib/utils";

interface AssociationHomeGuideProps {
  association: Association;
}

const features = [
  {
    title: "Services",
    description:
      "Publish the services your association offers, such as support hours and help for students.",
    icon: Briefcase,
  },
  {
    title: "Events",
    description: "Publish the events your association organizes.",
    icon: Calendar,
  },
];

export function AssociationHomeGuide({
  association,
}: AssociationHomeGuideProps) {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-8">
      <PageHeader
        title={
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-xl font-semibold tracking-tight text-foreground">
              Welcome to {association.name}
            </h1>
            {association.acronym ? (
              <Badge variant="secondary">{association.acronym}</Badge>
            ) : null}
          </div>
        }
      >
        <p className="text-sm text-muted-foreground">
          This page explains how to publish content for your association.
        </p>
      </PageHeader>

      <section className="flex flex-col gap-4">
        <h2 className="text-base font-medium">What you can manage</h2>
        <div className="grid gap-4 md:grid-cols-2">
          {features.map((feature) => {
            const Icon = feature.icon;
            return (
              <Card key={feature.title}>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Icon />
                    {feature.title}
                  </CardTitle>
                  <CardDescription>{feature.description}</CardDescription>
                </CardHeader>
              </Card>
            );
          })}
        </div>
      </section>

      <Separator />

      <section className="flex flex-col gap-4">
        <h2 className="text-base font-medium">Where it appears</h2>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Smartphone />
              UNI
            </CardTitle>
            <CardDescription>
              Approved services and events are shown in the UNI mobile app. They
              may also appear in other places in the future.
            </CardDescription>
          </CardHeader>
        </Card>
      </section>

      <Separator />

      <section className="flex flex-col gap-4">
        <h2 className="text-base font-medium">Need help?</h2>
        <Card>
          <CardHeader>
            <CardTitle>Contact NIFEUP</CardTitle>
            <CardDescription>
              If something goes wrong, contact the Núcleo de Informática.
            </CardDescription>
          </CardHeader>
          <CardFooter className="flex flex-wrap gap-2">
            <a
              href="mailto:geral@nifeup.com"
              className={cn(buttonVariants({ variant: "outline" }))}
            >
              <Mail />
              geral@nifeup.com
            </a>
            <a
              href="https://nifeup.com"
              target="_blank"
              rel="noreferrer"
              className={cn(buttonVariants({ variant: "ghost" }))}
            >
              nifeup.com
            </a>
          </CardFooter>
        </Card>
      </section>
    </div>
  );
}
