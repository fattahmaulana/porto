'use client';

import dynamic from 'next/dynamic';
import { Footer } from "@/components/footer";
import { Grid } from "@/components/grid";
import { FloatingNav } from "@/components/ui/floating-nav";
import { RecentProjects } from "@/components/recent-projects";
import Preloader from "@/components/ui/preloader";
import { navItems } from "@/data";
import App from '@/components/band/App';
import type { Profile } from "@/lib/profile";
import type { Project } from "@/lib/projects";

// Dynamic import CardSection with SSR disabled - it uses GSAP and Lenis which require browser APIs
const CardSection = dynamic(() => import("@/components/card/CardSection"), {
  ssr: false,
});

type HomePageProps = {
  profile: Profile;
  projects: Project[];
};

export const HomePage = ({ profile, projects }: HomePageProps) => {
  return (
    <>
      <Preloader />
      <main className="relative mx-auto flex flex-col items-center justify-center overflow-clip bg-black-100 px-5 sm:px-10">
        <FloatingNav navItems={navItems} />
    
        <div style={{ minHeight: "100vh", width: "100vw", backgroundColor: "black" }}>
          <App />
        </div>  

        <div className="w-full max-w-7xl">
          <Grid profile={profile} /> 
          <CardSection />
          <RecentProjects projects={projects} />
          <Footer />
        </div>
      </main>
    </>
  );
};
