import type { Metadata } from "next";
import { Page } from "@/components/Site";
import { pageMeta } from "@/lib/seo";
import { SourceLine } from "@/components/SourceLine";
import { ResultGlyph } from "@/components/ResultGlyph";
import { manifest } from "@/lib/data";
import { dateTime, num } from "@/lib/format";
import { CONSTANTS, RESULT_TEXT, RESULT_TEXT_SOURCE, RETAIL_SMILEY_TEXT, SOURCE, type ResultCode } from "@/lib/constants";

export const metadata: Metadata = pageMeta({
  title: "Data og metode",
  description: "Hvor data kommer fra, hvornår de er hentet, hvad de fire kontrolresultater betyder, hvordan man klager, og hvad Smileykortet ikke viser.",
  path: "/metode",
});

const ext = { target: "_blank", rel: "noopener noreferrer" } as const;

export default function MethodPage() {
  const m = manifest();
  const codes: ResultCode[] = [1, 2, 3, 4];
  return (
    <Page>
      <article className="grid max-w-[40rem] gap-8 text-body [&_h2]:text-title [&_h2]:font-bold [&_section]:grid [&_section]:gap-3">
        <header className="grid gap-2">
          <h1 className="h1">Data og metode</h1>
          <p className="text-lead text-muted">
            Smileykortet er et uafhængigt værktøj. Alle resultater kommer fra Fødevarestyrelsens åbne smileydata. Den officielle kilde er{" "}
            <a href={SOURCE.official} {...ext}>findsmiley.dk</a>.
          </p>
        </header>

        {/* Contents (GOV.UK pattern, round 3): the page is about 5 screens long on a phone. */}
        <nav aria-labelledby="indhold-titel" className="grid gap-1" data-testid="contents">
          <p id="indhold-titel" className="font-bold">
            På denne side
          </p>
          <ul className="border-t border-rule [&>li]:border-b [&>li]:border-rule">
            {[
              ["kilde", "Kilde"],
              ["betyder", "Hvad resultaterne betyder"],
              ["klage", "Resultater kan påklages og ændres"],
              ["ikke", "Hvad Smileykortet ikke viser, og hvorfor"],
              ["valg", "Smileykortets egne valg"],
            ].map(([id, label]) => (
              <li key={id}>
                <a href={`#${id}`} className="tap">
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <section aria-labelledby="kilde">
          <h2 id="kilde">Kilde</h2>
          {/* Phones: label and value grouped (4px), 16px between pairs. >= 640px: two columns. */}
          <dl className="grid gap-x-4 sm:grid-cols-[12rem_1fr] sm:gap-y-2 [&_dd]:mb-4 sm:[&_dd]:mb-0 [&_dt]:mb-1 sm:[&_dt]:mb-0" data-testid="manifest">
            <dt className="font-bold">Udgiver</dt>
            <dd>{m.source.publisher}</dd>
            <dt className="font-bold">Datasæt</dt>
            <dd>
              <a href={SOURCE.page} {...ext}>Hent smileydata</a> (filen{" "}
              <a href={m.source.url} {...ext}>Smileydata.xml</a> fra pub.fvst.dk, også som{" "}
              <a href={m.source.alternateUrl} {...ext}>Excel</a>)
            </dd>
            <dt className="font-bold">Data hentet</dt>
            <dd data-testid="fetched">{dateTime(m.fetchedAt)}</dd>
            <dt className="font-bold">Filen sidst ændret</dt>
            <dd>{dateTime(m.source.lastModified)} (Last-Modified fra Fødevarestyrelsens server)</dd>
            <dt className="font-bold">Enheder</dt>
            <dd>
              <span data-figure="units">{num(m.rows.units)}</span>, heraf {num(m.rows.withResult)} med et offentliggjort seneste resultat og{" "}
              {num(m.rows.withoutResult)} uden
            </dd>
            <dt className="font-bold">Postnumre</dt>
            <dd>{num(m.rows.postcodes)}</dd>
            <dt className="font-bold">Kæder (10+ enheder)</dt>
            <dd>{num(m.rows.chains)}</dd>
            <dt className="font-bold">Kantiner</dt>
            <dd>{num(m.rows.canteens)}</dd>
            <dt className="font-bold">Vilkår</dt>
            <dd>
              {m.source.licence} Se <a href={m.source.licenceUrl} {...ext}>Digitaliseringsstyrelsen</a> og{" "}
              <a href={SOURCE.page} {...ext}>betingelserne på findsmiley.dk</a> (læst {m.source.termsCheckedOn.split("-").reverse().join(".")}).
            </dd>
          </dl>
          <p>
            Datasættet hentes fra Fødevarestyrelsen og vises her uændret. Smileykortet opdateres ikke automatisk hver dag: et nyt
            udtræk hentes og kontrolleres, før det kommer på siden. Et resultat kan derfor være ændret, siden data blev hentet. Klik altid
            videre til kontrolrapporten.
          </p>
          <SourceLine />
        </section>

        <section aria-labelledby="betyder">
          <h2 id="betyder">Hvad resultaterne betyder</h2>
          {/* v2 r2: links land here from "Resultatkode 2" rows; the first screen used to open with the wholesale list. */}
          <p>
            Kort sagt: kode 1 er ingen anmærkninger, kode 2 til 4 er en anmærkning, og kode 4 er den strengeste. Står der
            &ldquo;Resultatkode 2&rdquo; eller &ldquo;Resultatkode 3&rdquo; ved en butik, restaurant eller kantine, står ordlyden i
            kontrolrapporten (<a href="#detail">detailvirksomheder</a>).
          </p>
          <p>Fødevarestyrelsens egne ord for resultatkoderne 1 til 4 i datasættet (den nummererede liste for engrosvirksomheder):</p>
          <ul className="grid gap-2">
            {codes.map((c) => (
              <li key={c} className={`rb t-r${c}`}>
                <ResultGlyph code={c} />
                <span>
                  <b>{c}:</b> {RESULT_TEXT[c]}
                </span>
              </li>
            ))}
            <li className="rb t-none">
              <ResultGlyph code={null} />
              <span>
                Intet kontrolresultat offentliggjort: enheden er registreret, men har ifølge findsmiley.dk &ldquo;enten endnu ikke fået kontrol,
                eller også er virksomheden indplaceret i risikogruppe ultralav&rdquo;.
              </span>
            </li>
          </ul>
          <p id="detail" className="scroll-mt-4">
            For detailvirksomheder (butikker, restauranter, kantiner) viser findsmiley.dk tre smileys, men datasættet bruger stadig kode 1
            til 4. Fødevarestyrelsen oplyser ikke, hvordan kode 2 og 3 svarer til de tre smileys. Derfor:
          </p>
          <dl className="grid border-t border-rule sm:grid-cols-[12rem_1fr] sm:[&>dt]:pr-4 [&>dd]:border-b [&>dd]:border-rule [&>dd]:pb-3 [&>dt]:pt-3 sm:[&>dt]:border-b sm:[&>dt]:border-rule sm:[&>dt]:pb-3 sm:[&>dd]:pt-3">
            <dt className="font-bold">Kode 1 og 4</dt>
            <dd>Samme tekst på begge skalaer: &ldquo;{RETAIL_SMILEY_TEXT[0]}&rdquo; og &ldquo;{RETAIL_SMILEY_TEXT[2]}&rdquo;.</dd>
            <dt className="font-bold">Kode 2 og 3, detail</dt>
            <dd>
              Smileykortet viser kun koden (&ldquo;Resultatkode 2&rdquo;); ordlyden står i kontrolrapporten. De tre smileys på findsmiley.dk
              hedder &ldquo;{RETAIL_SMILEY_TEXT[0]}&rdquo;, &ldquo;{RETAIL_SMILEY_TEXT[1]}&rdquo; og &ldquo;{RETAIL_SMILEY_TEXT[2]}&rdquo;.
            </dd>
            <dt className="font-bold">Fordelinger</dt>
            <dd>
              Tælles efter kode. Er der detailvirksomheder blandt enhederne, står kode 2 og 3 som &ldquo;Resultatkode 2&rdquo; og
              &ldquo;Resultatkode 3&rdquo;; teksten fra listen ovenfor bruges kun, når alle enhederne er engrosvirksomheder.
            </dd>
          </dl>
          <p>
            Vi viser aldrig selve smileyen; den aktuelle smiley står i kontrolrapporten. Kilde:{" "}
            <a href={RESULT_TEXT_SOURCE} {...ext}>Det betyder ikonerne</a>.
          </p>
          <p>
            Ikonerne her er Smileykortets egne. Vi bruger ikke Fødevarestyrelsens logo eller de officielle smileysymboler, fordi en smiley for
            en enkelt virksomhed til enhver tid skal svare til dens aktuelle smiley, og vores data er et øjebliksbillede.
          </p>
        </section>

        <section aria-labelledby="klage">
          <h2 id="klage">Resultater kan påklages og ændres</h2>
          <p>
            Fødevarestyrelsen offentliggør kontrolresultater, før klagemulighederne er udtømte. En virksomhed kan klage over fx indskærpelser,
            påbud og forbud til Miljø- og Fødevareklagenævnet; et bødeforlæg eller en politianmeldelse er ikke en afgørelse, der kan klages
            over hos Fødevarestyrelsen. Læs mere hos{" "}
            <a href={SOURCE.appeal} {...ext}>Fødevarestyrelsen om klager</a>. Et resultat kan derfor blive ændret eller fjernet. Den officielle
            og aktuelle kilde er altid <a href={SOURCE.official} {...ext}>findsmiley.dk</a>.
          </p>
        </section>

        <section aria-labelledby="ikke">
          <h2 id="ikke">Hvad Smileykortet ikke viser, og hvorfor</h2>
          <ul className="grid list-disc gap-2 pl-5">
            <li>Ingen lister over de &ldquo;værste&rdquo; steder. Enkelte navngivne virksomheder rangeres ikke; kun kæder (CVR med mindst 10 enheder) og samlede tal for postnumre og områder.</li>
            <li>Ingen telefonnumre, e-mails eller kontaktfunktioner. Mange enheder er enkeltmandsvirksomheder, og mange er reklamebeskyttede. Data må ikke bruges til markedsføring eller henvendelser.</li>
            <li>Kun felter, der skal bruges til opslag: navn, adresse, postnummer, by, CVR-nummer, branche, de fire seneste resultater med dato og link til rapporten. P-nummer og reklamebeskyttelsesfeltet bruges ikke.</li>
            <li>Ingen vurderinger af virksomheder. Resultaterne står med Fødevarestyrelsens ord.</li>
            <li>Ingen historik ud over de fire seneste kontroller, som datasættet indeholder. Kontroller før 24. januar 2012 vises heller ikke på findsmiley.dk.</li>
            <li>Ingen cookies, ingen statistik-scripts og ingen forespørgsler til andre sider. Søgninger efter navn sker i din browser.</li>
          </ul>
        </section>

        <section aria-labelledby="valg">
          <h2 id="valg">Smileykortets egne valg</h2>
          <p>Værdier, der ikke står i datasættet:</p>
          <ul className="border-t border-rule" data-testid="constants">
            {CONSTANTS.map((c) => (
              <li key={c.name} className="grid gap-1 border-b border-rule py-3">
                <p className="font-bold">{c.name}</p>
                <p>{c.value}</p>
                <p className="text-small text-muted">
                  Kilde: {c.sourceUrl ? <a href={c.sourceUrl} {...ext}>{c.source}</a> : c.source}. Kontrolleret{" "}
                  {c.verifiedOn.split("-").reverse().join(".")}.
                </p>
              </li>
            ))}
          </ul>
          <p>
            Andele er altid af enheder med et offentliggjort seneste resultat (n står ved siden af). Enheder uden resultat tælles for sig og
            aldrig som 0 eller som &ldquo;ingen anmærkninger&rdquo;.
          </p>
        </section>
      </article>
    </Page>
  );
}
