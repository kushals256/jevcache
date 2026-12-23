import { Article, H2, Sample, Table } from "@/components/Article"
import { CopyPrompt } from "@/components/Copy"
import { AGENT_PROMPT, INSTALL } from "@/content/agentPrompt"
import { GITHUB } from "@/content/links"

export default function AgentSetup() {
  return (
    <Article
      title="Let your coding agent set it up"
      updated="2026-12-23"
      lede="Paste one prompt into Claude Code, Codex, Cursor or any agent that can run commands. It installs MorrowCache, points your app at it, and shows you a question being answered without the model."
      head={
        <div className="row">
          <CopyPrompt />
        </div>
      }
    >
      <H2 id="steps">What your agent will do</H2>
      <ol>
        <li>
          Check that you have Node 22.5 or newer. If <code>npx</code> doesn’t work on your machine, it tries Docker, then
          a copy of the repository.
        </li>
        <li>
          Ask which judge you want, and for the keys it needs. They go in your <code>.env</code> file, and the prompt
          tells the agent never to commit them.
        </li>
        <li>
          Start MorrowCache at <code>http://127.0.0.1:8080</code>.
        </li>
        <li>
          Change your app’s base URL to <code>http://127.0.0.1:8080/v1</code>.
        </li>
        <li>Ask a question, reword it, and show you whether the saved answer was used.</li>
        <li>
          Leave a <code>SETUP_JEVCACHE.md</code> file in your project with the start command and your settings.
        </li>
      </ol>

      <H2 id="need">What you need</H2>
      <ul>
        <li>
          An app that calls its model through the OpenAI Chat Completions API. Most SDKs can, and{" "}
          <a href="/integrations">there is an example for each</a>.
        </li>
        <li>Node 22.5 or newer, or Docker.</li>
        <li>The key you already use for your model provider.</li>
        <li>
          An OpenRouter key for the default judge. If OpenRouter is also your provider, the same key does both jobs.
        </li>
      </ul>

      <H2 id="prompt">The prompt</H2>
      <p>
        This is exactly what the button copies. It is also in the repository, as{" "}
        <a href={`${GITHUB}/blob/main/AGENT_SETUP.md`}>AGENT_SETUP.md</a>.
      </p>
      <Sample label="Paste this into your agent" tall>
        {AGENT_PROMPT}
      </Sample>

      <H2 id="judge">Choose a judge</H2>
      <p>
        The judge decides whether two questions ask for the same thing. Jev is the default, and the only one{" "}
        <a href="/benchmark">we have measured</a>. Kev and Laya run on your own machine, so they need no OpenRouter key
        and have no fee. Try them on your own questions before you rely on them.
      </p>
      <Table
        label="Judges and their settings"
        head={["Judge", "Setting", "OpenRouter key"]}
        rows={[
          ["Jev, in the cloud", "Nothing to set. It’s the default", "Needed"],
          ["Kev, on your machine", "`ADJUDICATOR=kev`", "Not needed"],
          ["Laya, on your machine", "`ADJUDICATOR=laya`", "Not needed"],
          ["Laya for Apple silicon", "`ADJUDICATOR=laya-mlx`", "Not needed"],
          [
            "Another System One server",
            "`ADJUDICATOR=systemone`, plus `ADJUDICATOR_URL` and `ADJUDICATOR_MODEL`",
            "Not needed",
          ],
          ["No judge", "`ADJUDICATOR=none`", "Not needed"],
        ]}
      />
      <p>
        With no judge, or one that can’t be reached, MorrowCache still reuses word-for-word repeats and sends everything
        else to the model.
      </p>

      <H2 id="check">Check it yourself</H2>
      <p>While MorrowCache is running, this asks a question, rewords it, then repeats it exactly.</p>
      <Sample label="Terminal">{`${INSTALL} verify`}</Sample>
      <p>
        The first one should say MISS, because nothing is saved yet. The exact repeat should say HIT. The reworded one
        says HIT when the judge is confident, and MISS when it isn’t.
      </p>
      <ul>
        <li>
          Open <code>http://127.0.0.1:8080/stats</code> to see your hit rate, response times and estimated savings.
        </li>
        <li>
          Every response carries an <code>X-Jevcache</code> header that says HIT, MISS or BYPASS.
        </li>
        <li>
          If something looks wrong, <code>{INSTALL} doctor --live</code> checks the proxy, the judge and your provider
          one at a time.
        </li>
      </ul>

      <H2 id="undo">Undo it</H2>
      <p>
        Change the base URL back, and your app talks to your provider directly again. Your saved answers are in the{" "}
        <code>data</code> folder where you started MorrowCache. Delete it and they are gone.
      </p>
    </Article>
  )
}
