// Keys must match backend/apps/profiles/social.py
import type { IconType } from "react-icons";
import {
  FaBehance,
  FaDev,
  FaDiscord,
  FaDribbble,
  FaEnvelope,
  FaFacebook,
  FaGithub,
  FaGitlab,
  FaGlobe,
  FaInstagram,
  FaLinkedin,
  FaMedium,
  FaStackOverflow,
  FaTelegram,
  FaXTwitter,
  FaYoutube,
} from "react-icons/fa6";

export const SOCIAL_ICONS: Record<string, IconType> = {
  github: FaGithub,
  gitlab: FaGitlab,
  linkedin: FaLinkedin,
  x: FaXTwitter,
  instagram: FaInstagram,
  youtube: FaYoutube,
  medium: FaMedium,
  dev: FaDev,
  stackoverflow: FaStackOverflow,
  facebook: FaFacebook,
  dribbble: FaDribbble,
  behance: FaBehance,
  discord: FaDiscord,
  telegram: FaTelegram,
  email: FaEnvelope,
  website: FaGlobe,
};

export function getSocialIcon(slug: string): IconType {
  return SOCIAL_ICONS[slug] ?? FaGlobe;
}
