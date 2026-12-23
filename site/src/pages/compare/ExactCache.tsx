import { Versus } from "@/components/Versus"

export default function ExactCache() {
  return (
    <Versus
      path="/compare/exact-cache"
      title="MorrowCache or an exact cache"
      lede="An exact cache reuses an answer only when the request is identical. It can’t confuse two questions, and it pays again for every rewording."
      ours={[
        "It includes an exact cache and checks that first. A word-for-word repeat never waits for the judge.",
        "“Will I be charged a fee to cancel?” and “Is there a cancellation fee?” are two questions to an exact cache. The judge sees one.",
        "It knows that some answers expire. Live prices and scores are never reused, and answers about the weather or the news last 15 minutes.",
      ]}
      theirsTitle="Why use an exact cache"
      theirs={[
        "There is no judge to run, pay for or doubt. An identical request gets an identical answer.",
        "If your prompts come from templates, they already repeat exactly, and that is all you need.",
        <>
          Many gateways have one built in. You can also run MorrowCache this way, with <code>ADJUDICATOR=none</code>.
        </>,
      ]}
      pick="If software writes your prompts, use an exact cache. If people write them, the wording changes every time."
    />
  )
}
