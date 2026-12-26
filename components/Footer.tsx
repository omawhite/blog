import type React from "react";
import {
  GitHubIcon,
  LetterboxdIcon,
  LinkedInIcon,
} from "@/components/ui/brand-icons";
import { Button } from "@/components/ui/button";

interface SocialLink {
  label: string;
  href: string;
  icon: React.ReactNode;
}

const socialLinks: SocialLink[] = [
  {
    label: "GitHub",
    href: "https://github.com/omawhite",
    icon: <GitHubIcon />,
  },
  {
    label: "LinkedIn",
    href: "https://www.linkedin.com/in/omar-white-29b66ba3/",
    icon: <LinkedInIcon />,
  },
  {
    label: "Letterboxd",
    href: "https://letterboxd.com/louiswhite3019/",
    icon: <LetterboxdIcon />,
  },
];

export default function Footer() {
  return (
    <footer className="max-w-3xl mx-auto px-4 py-8 mt-16 border-t border-border">
      <div className="flex justify-center gap-1">
        {socialLinks.map((link) => (
          <Button key={link.label} variant="ghost" size="icon-sm" asChild>
            <a
              href={link.href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={link.label}
            >
              {link.icon}
            </a>
          </Button>
        ))}
      </div>
    </footer>
  );
}
