import { HomePage } from "@/components/home-page";
import profile from "@/data/profile.json";
import projects from "@/data/projects.json";

const MainPage = () => <HomePage profile={profile} projects={projects} />;

export default MainPage;
