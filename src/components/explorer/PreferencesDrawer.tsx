import { Check } from "lucide-react";
import { Topic } from "@/lib/catalogue/types";
import { Button } from "@/components/ui/button";

type PreferencesDrawerProps = {
  topics: Topic[];
  onToggleTopic: (topic: Topic) => void;
  onClearTopics: () => void;
};

export const TOPIC_OPTIONS: readonly Topic[] = [
  "art", "science", "maps", "music", "games", "culture", "archives", "education", "nature", "tech",
];

export const TOPIC_COLORS: Record<Topic, string> = {
  art: "var(--tag-art)",
  science: "var(--tag-science)",
  maps: "var(--tag-maps)",
  music: "var(--tag-music)",
  games: "var(--tag-games)",
  culture: "var(--tag-culture)",
  archives: "var(--tag-archives)",
  education: "var(--tag-education)",
  nature: "var(--tag-nature)",
  tech: "var(--tag-tech)",
};

export function PreferencesDrawer({ topics, onToggleTopic, onClearTopics }: PreferencesDrawerProps) {
  return (
    <div className="space-y-4">
      <p className="text-sm text-[var(--ui-muted)]">
        {topics.length === 0
          ? "Exploring everything. Pick topics to only see those."
          : `Only showing ${topics.length === 1 ? "this topic" : "these topics"}.`}
      </p>
      <div className="flex flex-wrap gap-2">
        {TOPIC_OPTIONS.map((topic) => {
          const selected = topics.includes(topic);
          return (
            <button
              key={topic}
              type="button"
              aria-pressed={selected}
              onClick={() => onToggleTopic(topic)}
              className={`inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border px-4 text-sm font-medium capitalize transition-all duration-150 active:scale-[0.95] ${
                selected
                  ? "fx-chip border-[var(--cta)] bg-[var(--cta)] text-white shadow-[0_2px_0_#9e2206]"
                  : "border-[color:var(--ui-border)] bg-white text-[var(--text-main)] shadow-[0_1px_0_rgba(0,0,0,0.05)] hover:-translate-y-0.5 hover:border-[#adb5c0] hover:bg-[color:var(--surface-soft)]"
              }`}
            >
              {selected ? (
                <Check className="h-3.5 w-3.5" />
              ) : (
                <span
                  aria-hidden="true"
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: TOPIC_COLORS[topic] }}
                />
              )}
              {topic}
            </button>
          );
        })}
      </div>
      {topics.length > 0 ? (
        <Button variant="ghost" size="sm" onClick={onClearTopics}>
          Clear topics and explore everything
        </Button>
      ) : null}
    </div>
  );
}
