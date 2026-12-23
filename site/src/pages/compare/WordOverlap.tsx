import { Versus } from "@/components/Versus"

export default function WordOverlap() {
  return (
    <Versus
      path="/compare/word-overlap"
      title="MorrowCache or matching by shared words"
      lede="Count the words two questions have in common, and reuse the answer when there are enough. It’s quick and free, and in our test it was wrong about half of the look-alikes."
      ours={[
        <>
          “Is there a fee to cancel within 2 hours?” and “…after 2 hours?” share 80% of their words and need opposite
          answers. <a href="/benchmark#one-word-apart">The judge scored them 0</a>.
        </>,
        "“Will I be charged a fee to cancel?” and “Is there a cancellation fee?” share 18% of their words and need the same answer. The judge scored them 0.94.",
        <>
          With a cut-off of 0.35, word overlap wrongly matched 26 of 53 look-alikes and found 12 of 50 real rewordings.{" "}
          <a href="/benchmark#first-test">The test is in the repository</a>.
        </>,
      ]}
      theirsTitle="Why match shared words"
      theirs={[
        "It needs no model, no network and no key, and adds no noticeable time.",
        "With a small, fixed vocabulary, such as menu commands, it can be good enough.",
        "It’s a fair way to find questions worth comparing. MorrowCache uses it for that, and leaves the decision to the judge.",
      ]}
      pick="Use shared words to find candidates. Don’t let them decide the answer."
    />
  )
}
