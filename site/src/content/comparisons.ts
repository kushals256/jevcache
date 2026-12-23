/** The main list on the comparison page. */
export const CHOICES = [
  {
    href: "/compare/always-call",
    name: "Calling the model every time",
    text: "When nearly every question is new, or every answer has to be live.",
  },
  {
    href: "/compare/exact-cache",
    name: "An exact cache",
    text: "When templates or scripts write your prompts, so repeats are identical. If you use a gateway, it probably has one.",
  },
  {
    href: "/guides/semantic-caching",
    name: "A similarity cache",
    text: "When speed matters most and a wrong answer now and then does little harm, for example when suggesting articles.",
  },
  {
    href: "/#how",
    name: "MorrowCache",
    text: "When people or agents ask for the same thing in their own words, and a wrong answer would cost you.",
  },
] as const

/** Listed under "Keep comparing" on each short comparison. */
export const APPROACHES = [
  {
    href: "/compare/always-call",
    name: "Calling the model every time",
    text: "Nothing to run and nothing to go wrong. You pay again for every repeat.",
  },
  {
    href: "/compare/exact-cache",
    name: "An exact cache",
    text: "Never mixes up two questions, and never recognizes a reworded one.",
  },
  {
    href: "/compare/word-overlap",
    name: "Matching by shared words",
    text: "Fast and free. In our test it was wrong about half of the look-alikes.",
  },
] as const

export const TOOLS = [
  {
    href: "/compare/gptcache",
    name: "GPTCache",
    text: "A Python library that matches by similarity. MorrowCache is a separate program that works from any language.",
  },
  {
    href: "/compare/litellm-cache",
    name: "LiteLLM",
    text: "A gateway to many providers, with caching built in. MorrowCache can sit in front of it.",
  },
  {
    href: "/compare/redis-semantic-cache",
    name: "Redis LangCache and RedisVL",
    text: "Built for many servers sharing one cache. Your code calls them before and after the model.",
  },
  {
    href: "/compare/gateway-caches",
    name: "Helicone, Cloudflare, Portkey, Bifrost and Kong",
    text: "What each gateway’s cache can match, and on which plan.",
  },
  APPROACHES[2],
] as const
