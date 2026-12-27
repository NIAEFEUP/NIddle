import { BookOpen, Briefcase, Calendar, GraduationCap } from "lucide-react";
import { Link } from "react-router";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

const dataTypes = [
  {
    icon: Calendar,
    title: "Events",
    description: "Events organized by student associations.",
  },
  {
    icon: Briefcase,
    title: "Services",
    description: "Services provided by associations and their schedules.",
  },
  {
    icon: GraduationCap,
    title: "Faculties",
    description: "Information about the faculties.",
  },
  {
    icon: BookOpen,
    title: "Courses",
    description: "Information about the courses of each faculty.",
  },
];

const steps = [
  {
    title: "Get in touch",
    description: "Contact NIFEUP to bring your association to NIddle.",
  },
  {
    title: "Get your account",
    description: "NIFEUP sets up your association and your account.",
  },
  {
    title: "Submit requests",
    description: "Create, edit or remove events and services as requests.",
  },
  {
    title: "Go live",
    description: "Once approved, the changes are available in the apps.",
  },
];

export function LandingPage() {
  return (
    <div className="flex min-h-svh flex-col">
      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-16 px-6 py-20">
        <section className="flex flex-col items-center gap-6 text-center">
          <h1 className="text-5xl font-semibold tracking-tight">NIddle</h1>
          <p className="text-lg text-muted-foreground">
            The shared backend behind NIFEUP projects. One place to manage the
            data that student associations and apps rely on.
          </p>
          <Link to="/login" className={buttonVariants()}>
            Login
          </Link>
        </section>

        <section className="flex flex-col gap-4">
          <h2 className="text-2xl font-semibold tracking-tight">
            What is NIddle?
          </h2>
          <p className="text-muted-foreground">
            NIddle keeps university and association data in one place, so apps
            such as UNI can stay up to date without shipping a new release every
            time something changes.
          </p>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {dataTypes.map(({ icon: Icon, title, description }) => (
              <Card key={title}>
                <CardHeader>
                  <Icon className="size-5 text-muted-foreground" />
                  <CardTitle>{title}</CardTitle>
                  <CardDescription>{description}</CardDescription>
                </CardHeader>
              </Card>
            ))}
          </div>
        </section>

        <section className="flex flex-col gap-4">
          <h2 className="text-2xl font-semibold tracking-tight">
            How it works
          </h2>
          <p className="text-muted-foreground">
            Associations manage their content from the NIddle dashboard. Every
            change is reviewed before it goes live.
          </p>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map(({ title, description }, index) => (
              <Card key={title}>
                <CardHeader>
                  <span className="text-sm text-muted-foreground">
                    {index + 1}
                  </span>
                  <CardTitle>{title}</CardTitle>
                  <CardDescription>{description}</CardDescription>
                </CardHeader>
              </Card>
            ))}
          </div>
        </section>
      </main>

      <footer>
        <Separator />
        <div className="mx-auto flex max-w-4xl flex-wrap justify-between gap-2 p-6 text-sm text-muted-foreground">
          <span>NIddle · Made by NIFEUP</span>
          <a href="mailto:geral@nifeup.com" className="hover:text-foreground">
            geral@nifeup.com
          </a>
        </div>
      </footer>
    </div>
  );
}

export default LandingPage;
