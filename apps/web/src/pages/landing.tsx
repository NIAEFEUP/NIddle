import { ArrowRight, BookOpen, Mail } from "lucide-react";
import { Link } from "react-router";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";

export function LandingPage() {
  return (
    <div className="flex min-h-svh flex-col">
      <main className="flex-1">
        <section className="mx-auto max-w-3xl flex flex-col items-center gap-6 text-center px-6 py-20">
          <h1 className="text-4xl md:text-6xl font-bold tracking-tight">
            NIddle
          </h1>
          <Badge variant="secondary">By NIFEUP</Badge>
          <p className="text-lg text-muted-foreground">
            NIddle is a service dedicated to managing and providing static data
            for the UNI mobile application. It serves as a central hub for
            university-related information such as faculty and course events,
            academic services, and student association content. The primary goal
            of NIddle is to provide a reliable, easily maintainable API and
            administration interface for the UNI app, ensuring that static
            resources are kept up-to-date and accessible without requiring
            frequent mobile application releases.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link to="/login" className={buttonVariants({ size: "lg" })}>
              Get started
              <ArrowRight />
            </Link>
            <a
              href="/api/docs"
              className={buttonVariants({ variant: "outline", size: "lg" })}
            >
              <BookOpen />
              API docs
            </a>
            <a
              href="https://github.com/NIAEFEUP/NIddle"
              target="_blank"
              rel="noreferrer"
              className={buttonVariants({ variant: "ghost", size: "lg" })}
            >
              GitHub
            </a>
          </div>
        </section>
      </main>

      <footer>
        <Separator />
        <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-2 px-6 py-6 text-sm text-muted-foreground md:flex-row">
          <span>NIddle · Made by NIFEUP</span>
          <a
            href="mailto:niaefeup@fe.up.pt"
            className="flex items-center gap-2 hover:text-foreground"
          >
            <Mail className="size-4" />
            Contact NIFEUP
          </a>
        </div>
      </footer>
    </div>
  );
}

export default LandingPage;
