import { BentoGrid, BentoGridItem } from "@/components/ui/bento-grid";
import { gridItems } from "@/data";
import type { Profile } from "@/lib/profile";

export const Grid = ({ profile }: { profile: Profile }) => {
  return (
    <section id="about">
      <BentoGrid>
        {gridItems.map((gridItem) => (
          <BentoGridItem
            key={gridItem.id}
            {...gridItem}
            {...(gridItem.id === 1
              ? {
                  description: profile.about,
                  education: profile.education,
                  title2: profile.education.length ? gridItem.title2 : undefined,
                }
              : { skills: profile.skills })}
          />
        ))}
      </BentoGrid>
    </section>
  );
};
