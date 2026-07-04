import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import Navigation from "@/components/Navigation";
import { SITE_NAME } from "@/lib/brand";

type LegalDocumentLayoutProps = {
  title: string;
  children: ReactNode;
};

export function LegalDocumentLayout({ title, children }: LegalDocumentLayoutProps) {
  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <main className="container mx-auto max-w-3xl px-6 py-12 md:py-16">
        <p className="text-sm text-muted-foreground mb-2">
          <Link to="/auth" className="hover:text-foreground underline-offset-2 hover:underline">
            Back to sign in
          </Link>
        </p>
        <h1 className="font-heading text-3xl font-bold text-foreground mb-8">{title}</h1>
        <div className="prose prose-neutral dark:prose-invert max-w-none space-y-4 text-muted-foreground leading-relaxed">
          {children}
        </div>
        <p className="mt-10 text-sm text-muted-foreground">
          Questions? Contact us at{" "}
          <a href="mailto:hello@medibrick.com" className="text-foreground hover:underline">
            hello@medibrick.com
          </a>
          .
        </p>
        <p className="mt-4 text-xs text-muted-foreground">
          © {new Date().getFullYear()} {SITE_NAME}. All rights reserved.
        </p>
      </main>
    </div>
  );
}
