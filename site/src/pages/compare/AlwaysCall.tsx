import { Versus } from "@/components/Versus"

export default function AlwaysCall() {
  return (
    <Versus
      path="/compare/always-call"
      title="MorrowCache or calling the model every time"
      lede="Without a cache, every question goes to the model. It’s simple, the answer is always fresh, and you pay again for questions it has already answered."
      ours={[
        "A word-for-word repeat comes back in a few milliseconds and costs you nothing at your provider.",
        <>
          A reworded one took about 0.4 seconds in <a href="/benchmark#speed">our recorded sessions</a>, against 3.7 for a
          model call.
        </>,
        "When an agent retries a step, it gets the same written answer. Steps that call tools always go to the model.",
        "If anything about the cache fails, the question goes to the model as before.",
      ]}
      theirsTitle="Why skip the cache"
      theirs={[
        "There is nothing to run, and no chance of an old or mismatched answer.",
        "New questions are quicker. MorrowCache adds 0.3 to 0.5 seconds when it has saved answers to compare.",
        "If you make few calls, the savings won’t be worth another moving part.",
      ]}
      pick="Start without a cache. Add one when you see the same questions coming back."
    />
  )
}
