import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Navigation from "@/components/Navigation";
import SEO from "@/components/SEO";
import { SITE_NAME } from "@/lib/brand";
import { Briefcase, BookOpen } from "lucide-react";

type Post = {
  id: string;
  title: string;
  slug: string;
  content: string;
  author: string;
  created_at: string;
};

export default function Blog() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const { data } = await supabase
        .from("blog_posts")
        .select("id,title,slug,content,author,created_at")
        .eq("status", "published")
        .order("created_at", { ascending: false });
      setPosts((data as Post[]) ?? []);
      setLoading(false);
    })();
  }, []);

  return (
    <div className="min-h-screen bg-background">
      <SEO
        title={`${SITE_NAME} Blog — Healthcare Staffing Insights`}
        description="Articles on healthcare staffing, locum hiring, and marketplace trust in India."
        path="/blog"
      />
      <Navigation />
      <div className="container mx-auto max-w-3xl px-4 py-16">
        <header className="mb-12">
          <h1 className="text-4xl md:text-5xl font-bold tracking-tight">{SITE_NAME} Blog</h1>
          <p className="text-muted-foreground mt-3">Insights on Indian healthcare staffing</p>
        </header>

        {loading ? (
          <p className="text-muted-foreground">Loading…</p>
        ) : posts.length === 0 ? (
          <Card className="p-8 md:p-10 text-center border-border">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-muted">
              <BookOpen className="h-6 w-6 text-muted-foreground" />
            </div>
            <h2 className="text-xl font-semibold text-foreground mb-2">Articles coming soon</h2>
            <p className="text-muted-foreground max-w-md mx-auto mb-6">
              We&apos;re preparing guides on locum hiring, credential verification, and staffing best
              practices for Indian hospitals.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Button asChild>
                <Link to="/jobs">
                  <Briefcase className="mr-2 h-4 w-4" />
                  Browse Jobs
                </Link>
              </Button>
              <Button variant="outline" asChild>
                <Link to="/how-it-works">How it works</Link>
              </Button>
            </div>
          </Card>
        ) : (
          <div className="space-y-6">
            {posts.map((p) => {
              const excerpt = p.content.replace(/[#*`>_~\-]/g, "").trim().slice(0, 180);
              return (
                <Link key={p.id} to={`/blog/${p.slug}`} className="block">
                  <Card className="p-6 hover:shadow-lg hover:-translate-y-0.5 transition-all">
                    <p className="text-xs text-muted-foreground mb-2">
                      {new Date(p.created_at).toLocaleDateString("en-IN", {
                        year: "numeric",
                        month: "long",
                        day: "numeric",
                      })}
                    </p>
                    <h2 className="text-2xl font-semibold mb-2">{p.title}</h2>
                    <p className="text-muted-foreground line-clamp-3">{excerpt}…</p>
                  </Card>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
