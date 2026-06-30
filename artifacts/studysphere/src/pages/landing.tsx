import { useAuth } from "@workspace/replit-auth-web";
import { Button } from "@/components/ui/button";
import { Redirect } from "wouter";

export default function Landing() {
  const { isAuthenticated, login } = useAuth();

  if (isAuthenticated) {
    return <Redirect to="/dashboard" />;
  }

  return (
    <div className="min-h-[100dvh] flex flex-col">
      <header className="py-6 px-8 flex justify-between items-center border-b bg-white">
        <div className="font-bold text-2xl tracking-tight text-primary">StudySphere</div>
        <Button onClick={login} variant="outline" className="font-medium border-primary/20 hover:bg-primary/10">
          Log in
        </Button>
      </header>

      <main className="flex-1 flex flex-col lg:flex-row items-center justify-center p-8 lg:p-24 gap-12 bg-cream-50">
        <div className="max-w-xl space-y-8 flex-1">
          <div className="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 border-transparent bg-secondary text-secondary-foreground">
            A new way to study
          </div>
          <h1 className="text-5xl lg:text-7xl font-bold tracking-tighter text-foreground leading-[1.1]">
            Stop studying <span className="text-primary italic">alone.</span>
          </h1>
          <p className="text-xl text-muted-foreground leading-relaxed">
            The virtual study group platform for students who want dead-simple task tracking, real-time focus sessions, and groups that actually show up.
          </p>
          <div className="flex gap-4">
            <Button size="lg" onClick={login} className="text-lg px-8 py-6 h-auto shadow-lg hover:shadow-xl transition-all">
              Get Started
            </Button>
          </div>
        </div>

        <div className="flex-1 w-full max-w-2xl">
          <div className="relative rounded-2xl overflow-hidden shadow-2xl border-4 border-white aspect-video bg-muted">
            <img 
              src="/hero-image.png" 
              alt="Students studying together" 
              className="object-cover w-full h-full"
            />
          </div>
        </div>
      </main>
    </div>
  );
}
