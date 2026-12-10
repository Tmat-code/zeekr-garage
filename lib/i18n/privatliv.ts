// P55: teksten til siden "Privatliv & cookies" (/privatliv) på da/sv/en (+ nb, P77 N2).
// Godkendt ordret af Torben 30-11-2026 - ret IKKE i teksten uden at han har set
// det (siden må ikke love noget, vi ikke holder). Ligger UDEN FOR ordbogen, så
// den lange tekst kun hentes af selve siden og ikke kommer med i klient-bundlen.
// P93d: push-afsnittene (gemmer/hvor/hvor længe/slet/cookies) godkendt af Torben 6-12-2026.
// P93e: Hvor længe (log ind igen) + Cookies (push ønsket + "Ikke nu") godkendt af Torben 6-12-2026.
// P101: Cookies nævner "Luk" på boksen om hjemmeskærmen (7-12-2026).
//
// Inline-markup (renderes af app/privatliv/page.tsx): **fed**, [tekst](/sti),
// og mail-adresser bliver til mailto-links.

import type { UiSprog } from './sprog';

export type PrivatlivBlok =
  | { type: 'p'; tekst: string }
  | { type: 'liste'; punkter: string[] }
  | { type: 'tabel'; hoved: string[]; raekker: string[][] };

export type PrivatlivTekst = {
  metaTitel: string;
  titel: string;
  intro: string;
  opdateret: string;
  sektioner: { id: string; overskrift: string; blokke: PrivatlivBlok[] }[];
};

const da: PrivatlivTekst = {
  "metaTitel": "Privatliv & cookies",
  "titel": "Privatliv & cookies",
  "intro": "Zeekr Garage er et uofficielt, ikke-kommercielt ejer-community, drevet af en privatperson. Her står i almindeligt sprog, hvad vi gemmer om dig, hvorfor, og hvordan du sletter det.",
  "opdateret": "Sidst opdateret: 10. december 2026",
  "sektioner": [
    {
      "id": "bag",
      "overskrift": "Hvem står bag",
      "blokke": [
        {
          "type": "p",
          "tekst": "Zeekr Garage drives af **Torben Mathiasen**. Spørgsmål om dine data: skriv til **kontakt@zeekr-garage.dk** eller via [Kontakt-siden](/kontakt) (kræver login)."
        }
      ]
    },
    {
      "id": "gemmer",
      "overskrift": "Hvad vi gemmer",
      "blokke": [
        {
          "type": "liste",
          "punkter": [
            "**Konto:** din e-mail og dit password. Passwordet gemmes krypteret - ingen kan læse det. Mailen vises aldrig offentligt.",
            "**Profil:** visningsnavn og evt. profilbillede (offentligt) og dit valgte sprog.",
            "**Biler:** model og variant (tæller med i \"mig med\" og rapporter). Stelnummer (VIN) og noter, hvis du skriver dem - dem kan kun du se.",
            "**Det du skriver:** tråde, svar, fejlmeldinger, ønsker, kommentarer, billeder, videoer og \"mig med\"-stemmer. Det er offentligt.",
            "**Private beskeder:** kun synlige for dem i samtalen. Anmelder nogen en besked, kan staben læse den.",
            "**Andet:** notifikationer, tråde du følger, brugere du har blokeret, tilmeldinger til events og henvendelser via Kontakt.",
            "**Mail ved svar:** svarer nogen i en tråd, du har startet, får du en mail med starten af svaret - højst én pr. tråd, indtil du har læst den. Du slår det fra i [Min garage](/garage) eller med linket i mailen.",
            "**Notifikationer på telefonen:** slår du dem til i [Min garage](/garage), gemmer vi for hver enhed: en adresse, som Apple, Google eller din browser har givet enheden (så beskeden kan nå frem), to nøgler der krypterer beskeden, dit sprog, en kort betegnelse for enheden (fx \"iphone hjemmeskaerm\" eller \"android Chrome\") og hvornår den blev tilmeldt og sidst fik en besked. Vi gemmer ikke telefonnummer eller telefonens navn.",
            "**Login-log:** når du logger ind, gemmes tidspunkt og hvilken konto - af sikkerhedshensyn. Selve siden gemmer ikke din IP-adresse - den ser kun Cloudflare (se nedenfor).",
            "**Moderation:** griber staben ind (fx skjuler et indlæg eller giver en advarsel), gemmes en intern log af det."
          ]
        },
        {
          "type": "p",
          "tekst": "Vi gemmer ikke betalingsoplysninger, telefonnummer eller adresse, og vi følger ikke med i, hvad den enkelte klikker på. Vi ser kun samlede besøgstal (se afsnittet om cookies)."
        }
      ]
    },
    {
      "id": "hvorfor",
      "overskrift": "Hvorfor",
      "blokke": [
        {
          "type": "liste",
          "punkter": [
            "For at du kan have en konto og være med i forummet og på feedback-boardet.",
            "For at samle ejernes erfaringer til rapporter, som kan sendes til Zeekr. Rapporterne indeholder meldingernes tekst, antal \"mig med\" og kommentarer med visningsnavn - aldrig mail, VIN eller noter.",
            "For at holde siden sikker og ordentlig (login-log og moderation)."
          ]
        },
        {
          "type": "p",
          "tekst": "Vi sælger aldrig data og viser ingen reklamer."
        }
      ]
    },
    {
      "id": "hvor",
      "overskrift": "Hvor",
      "blokke": [
        {
          "type": "p",
          "tekst": "Alt gemmes på vores egen server i Danmark, undtagen videoer (se nedenfor). Der tages en sikkerhedskopi hver nat, som også ligger hos os i Danmark. Også oversættelse af indlæg og behandling af videoer sker på serveren - teksten sendes ikke til Google eller lignende."
        },
        {
          "type": "p",
          "tekst": "Disse amerikanske tjenester hjælper til, så data kan blive behandlet uden for EU:"
        },
        {
          "type": "liste",
          "punkter": [
            "**Cloudflare** - al trafik til siden går igennem Cloudflare, som beskytter mod angreb. Cloudflare ser din IP-adresse og hvilke sider du besøger. Videoer fra forummet gemmes og afspilles fra Cloudflares lager (Cloudflare R2) i EU.",
            "**Resend** - sender vores mails (bekræft konto, nulstil password, event-opdateringer, svar i dine tråde). Resend ser din mailadresse og mailens indhold.",
            "**Apples og Googles push-tjenester** - bruges kun, hvis du slår notifikationer til. Beskeden går gennem din telefons egen push-tjeneste: Apple på iPhone, og Google på Android og i Chrome. Bruger du Firefox eller Edge, går den gennem Mozilla eller Microsoft. Indholdet er krypteret, så de kan ikke læse det. De ser kun, at der sendes en besked til din enhed, og hvornår."
          ]
        },
        {
          "type": "p",
          "tekst": "Indeholder et indlæg et link med forhåndsvisning, hentes billedet direkte fra den anden hjemmeside, som så kan se din IP-adresse."
        }
      ]
    },
    {
      "id": "laengde",
      "overskrift": "Hvor længe",
      "blokke": [
        {
          "type": "liste",
          "punkter": [
            "**Konto, profil, biler, VIN og noter:** indtil du forlader garagen.",
            "**Det du har skrevet og dine \"mig med\":** bliver stående uden navn, når du forlader garagen. En fejlmelding eller tråd skal give mening for de andre ejere, og en stemme må ikke forsvinde fra et tal, der er sendt til Zeekr.",
            "**Videoer:** så længe indlægget findes. Den oprindelige fil fra din telefon slettes, så snart videoen er behandlet - senest efter et døgn.",
            "**Private beskeder:** bliver hos modtageren, uden dit navn.",
            "**Notifikationer, følgninger, blokeringer og kommende event-tilmeldinger:** slettes, når du forlader garagen.",
            "**Henvendelser via Kontakt:** teksten bliver, dit navn og din svar-mail fjernes.",
            "**Login-log:** slettes, når du forlader garagen.",
            "**Notifikationer på telefonen:** enhedens oplysninger slettes, når du slår det fra i Min garage, når du logger ud på enheden (\"Log ud overalt\" sletter alle dine enheder; logger du ind igen på samme enhed, tilmeldes den igen af sig selv), og når du forlader garagen. Svarer Apple eller Google, at adressen ikke virker længere, sletter vi den automatisk.",
            "**Moderations-log:** gemmes også, efter du har forladt garagen.",
            "**Sikkerhedskopier:** de gamle kopier udskiftes løbende, så det, du har slettet, forsvinder også fra kopierne - typisk inden for ca. 6 måneder."
          ]
        }
      ]
    },
    {
      "id": "slet",
      "overskrift": "Sådan sletter du din konto",
      "blokke": [
        {
          "type": "p",
          "tekst": "Gå til [Min garage](/garage), nederst: **Forlad garagen**. Skriv SLET og bekræft. Det sker med det samme:"
        },
        {
          "type": "liste",
          "punkter": [
            "Dit navn, profilbillede, sprog, VIN, noter, mail, password, login-log og tilmeldinger til notifikationer på telefonen slettes.",
            "Du bliver logget ud på alle enheder.",
            "Din mail kan bruges til en ny konto senere.",
            "Indlæg, kommentarer, meldinger og \"mig med\" bliver stående med \"Ejer\" i stedet for dit navn."
          ]
        },
        {
          "type": "p",
          "tekst": "Har du skrevet noget personligt i et indlæg, som du vil have helt fjernet, så skriv til os, før du forlader garagen."
        }
      ]
    },
    {
      "id": "rettigheder",
      "overskrift": "Dine rettigheder",
      "blokke": [
        {
          "type": "p",
          "tekst": "Du retter selv navn, profilbillede, biler, sprog og mail i [Min garage](/garage), og du sletter selv din konto (se ovenfor). Vil du se, hvad vi har gemt om dig, eller gøre indsigelse mod noget, så skriv til **kontakt@zeekr-garage.dk**. Er du utilfreds, kan du klage til Datatilsynet ([datatilsynet.dk](https://www.datatilsynet.dk))."
        }
      ]
    },
    {
      "id": "cookies",
      "overskrift": "Cookies",
      "blokke": [
        {
          "type": "p",
          "tekst": "Vi bruger kun cookies, der er nødvendige for, at siden virker. Derfor er der intet cookie-banner."
        },
        {
          "type": "tabel",
          "hoved": [
            "Cookie",
            "Hvad den gør",
            "Hvor længe"
          ],
          "raekker": [
            [
              "sb-zeekr-garage-auth",
              "Holder dig logget ind",
              "Til du logger ud, højst 400 dage"
            ],
            [
              "zg_sprog",
              "Husker det sprog, du har valgt",
              "1 år"
            ],
            [
              "__cf_bm (Cloudflare)",
              "Kan blive sat for at skelne mennesker fra robotter",
              "30 minutter"
            ]
          ]
        },
        {
          "type": "p",
          "tekst": "Ingen statistik-, reklame- eller sporings-cookies. Slår du notifikationer til, lægger browseren en lille hjælper ind (en \"service worker\"). Den viser kun beskederne og åbner det rigtige sted på siden, når du trykker. Den gemmer ingen sider eller data. Desuden husker browseren, at du har slået notifikationer til på enheden (sammen med et internt kontonummer - ikke dit navn eller din mail), så de kan starte igen af sig selv, når du logger ind. Det slettes, når du slår notifikationer fra i Min garage. Vælger du \"Ikke nu\" ved beskeden om at bruge det samme sted hver gang, husker browseren det i 30 dage. Lukker du boksen om at lægge garagen på hjemmeskærmen, husker browseren det i 7 dage - vælger du \"Vis ikke igen\", husker den det for altid. Er du logget ind, gemmes det også på din konto, sammen med om du har åbnet garagen fra hjemmeskærmen, så boksen ikke kommer igen på dine andre enheder. Vælger du lys eller mørk skærm, husker browseren det på enheden. Ellers gemmer vi ikke noget i din browser. Til besøgsstatistik bruger vi Cloudflare Web Analytics. Den bruger ingen cookies, bruger ikke din IP-adresse til at genkende dig og følger dig ikke på tværs af sider eller dage. Vi ser kun samlede tal: antal besøg, hvilke sider der læses, hvilket land og hvilken slags enhed besøget kommer fra, og om man kom fra fx Google eller Facebook."
        }
      ]
    },
    {
      "id": "billeder",
      "overskrift": "Billeder, videoer og placering",
      "blokke": [
        {
          "type": "p",
          "tekst": "Når du lægger et billede op, fjerner vi automatisk de skjulte oplysninger, som kameraet gemmer i filen, fx GPS-placering, tidspunkt og telefonmodel. Selve billedet bliver ikke ændret, men meget store billeder bliver gjort lidt mindre. Tænk stadig over, hvad der kan ses PÅ billedet, fx nummerplade eller husnummer."
        },
        {
          "type": "p",
          "tekst": "Når du lægger en video op, laver vi den om til et almindeligt format i mindre størrelse, så den kan afspilles på alle telefoner. Samtidig fjernes de skjulte oplysninger, fx GPS-placering, tidspunkt og telefonmodel. Lyden er med i videoen - tænk over, hvad der kan ses og høres, fx nummerplader, ansigter og samtaler."
        }
      ]
    }
  ]
};

const sv: PrivatlivTekst = {
  "metaTitel": "Integritet & cookies",
  "titel": "Integritet & cookies",
  "intro": "Zeekr Garage är ett inofficiellt, icke-kommersiellt ägarcommunity som drivs av en privatperson. Här står det på vanlig svenska vad vi sparar om dig, varför, och hur du raderar det.",
  "opdateret": "Senast uppdaterad: 10 december 2026",
  "sektioner": [
    {
      "id": "bag",
      "overskrift": "Vem står bakom",
      "blokke": [
        {
          "type": "p",
          "tekst": "Zeekr Garage drivs av **Torben Mathiasen** i Danmark. Frågor om dina uppgifter: skriv till **kontakt@zeekr-garage.dk** eller via [Kontakt-sidan](/kontakt) (kräver inloggning). Du får gärna skriva på svenska."
        }
      ]
    },
    {
      "id": "gemmer",
      "overskrift": "Vad vi sparar",
      "blokke": [
        {
          "type": "liste",
          "punkter": [
            "**Konto:** din e-post och ditt lösenord. Lösenordet sparas krypterat - ingen kan läsa det. E-postadressen visas aldrig offentligt.",
            "**Profil:** visningsnamn och ev. profilbild (offentligt) och ditt valda språk.",
            "**Bilar:** modell och variant (räknas med i \"jag med\" och rapporter). Chassinummer (VIN) och anteckningar, om du skriver dem - dem kan bara du se.",
            "**Det du skriver:** trådar, svar, felrapporter, önskemål, kommentarer, bilder, videor och \"jag med\"-röster. Det är offentligt.",
            "**Privata meddelanden:** syns bara för dem i konversationen. Anmäler någon ett meddelande kan teamet läsa det.",
            "**Övrigt:** notiser, trådar du följer, användare du har blockerat, anmälningar till events och meddelanden via Kontakt.",
            "**Mejl vid svar:** om någon svarar i en tråd som du har startat får du ett mejl med början av svaret - högst ett per tråd tills du har läst den. Du stänger av det i [Mitt garage](/garage) eller med länken i mejlet.",
            "**Notiser i telefonen:** om du slår på dem i [Mitt garage](/garage) sparar vi för varje enhet: en adress som Apple, Google eller din webbläsare har gett enheten (så att notisen når fram), två nycklar som krypterar notisen, ditt språk, en kort beteckning för enheten (t.ex. \"iphone hjemmeskaerm\" eller \"android Chrome\") och när den registrerades och senast fick en notis. Vi sparar inte telefonnummer eller telefonens namn.",
            "**Inloggningslogg:** när du loggar in sparas tidpunkt och vilket konto - av säkerhetsskäl. Själva sidan sparar inte din IP-adress - den ser bara Cloudflare (se nedan).",
            "**Moderering:** om teamet ingriper (t.ex. döljer ett inlägg eller ger en varning) sparas en intern logg över det."
          ]
        },
        {
          "type": "p",
          "tekst": "Vi sparar inga betaluppgifter, telefonnummer eller adress, och vi följer inte vad den enskilda klickar på. Vi ser bara samlade besökssiffror (se avsnittet om cookies)."
        }
      ]
    },
    {
      "id": "hvorfor",
      "overskrift": "Varför",
      "blokke": [
        {
          "type": "liste",
          "punkter": [
            "För att du ska kunna ha ett konto och vara med i forumet och på feedback-boarden.",
            "För att samla ägarnas erfarenheter i rapporter som kan skickas till Zeekr. Rapporterna innehåller felrapporternas text, antal \"jag med\" och kommentarer med visningsnamn - aldrig e-post, VIN eller anteckningar.",
            "För att hålla sidan säker och schysst (inloggningslogg och moderering)."
          ]
        },
        {
          "type": "p",
          "tekst": "Vi säljer aldrig uppgifter och visar ingen reklam."
        }
      ]
    },
    {
      "id": "hvor",
      "overskrift": "Var",
      "blokke": [
        {
          "type": "p",
          "tekst": "Allt sparas på vår egen server i Danmark, utom videor (se nedan). Varje natt tas en säkerhetskopia som också ligger hos oss i Danmark. Även översättning av inlägg och bearbetning av videor sker på servern - texten skickas inte till Google eller liknande."
        },
        {
          "type": "p",
          "tekst": "Dessa amerikanska tjänster hjälper till, så uppgifter kan behandlas utanför EU:"
        },
        {
          "type": "liste",
          "punkter": [
            "**Cloudflare** - all trafik till sidan går via Cloudflare, som skyddar mot attacker. Cloudflare ser din IP-adress och vilka sidor du besöker. Videor från forumet sparas och spelas upp från Cloudflares lagring (Cloudflare R2) i EU.",
            "**Resend** - skickar våra mejl (bekräfta konto, återställ lösenord, event-uppdateringar, svar i dina trådar). Resend ser din e-postadress och mejlets innehåll.",
            "**Apples och Googles push-tjänster** - används bara om du slår på notiser. Notisen går via din telefons egen push-tjänst: Apple på iPhone, och Google på Android och i Chrome. Använder du Firefox eller Edge går den via Mozilla eller Microsoft. Innehållet är krypterat, så de kan inte läsa det. De ser bara att en notis skickas till din enhet, och när."
          ]
        },
        {
          "type": "p",
          "tekst": "Innehåller ett inlägg en länk med förhandsvisning hämtas bilden direkt från den andra webbplatsen, som då kan se din IP-adress."
        }
      ]
    },
    {
      "id": "laengde",
      "overskrift": "Hur länge",
      "blokke": [
        {
          "type": "liste",
          "punkter": [
            "**Konto, profil, bilar, VIN och anteckningar:** tills du lämnar garaget.",
            "**Det du har skrivit och dina \"jag med\":** ligger kvar utan namn när du lämnar garaget. En felrapport eller tråd ska vara begriplig för de andra ägarna, och en röst får inte försvinna ur en siffra som har skickats till Zeekr.",
            "**Videor:** så länge inlägget finns. Originalfilen från din telefon raderas så snart videon är bearbetad - senast efter ett dygn.",
            "**Privata meddelanden:** ligger kvar hos mottagaren, utan ditt namn.",
            "**Notiser, följda trådar, blockeringar och kommande event-anmälningar:** raderas när du lämnar garaget.",
            "**Meddelanden via Kontakt:** texten ligger kvar, ditt namn och din svarsadress tas bort.",
            "**Inloggningslogg:** raderas när du lämnar garaget.",
            "**Notiser i telefonen:** enhetens uppgifter raderas när du stänger av dem i Mitt garage, när du loggar ut på enheten (\"Logga ut överallt\" raderar alla dina enheter; loggar du in igen på samma enhet, anmäls den igen av sig själv) och när du lämnar garaget. Svarar Apple eller Google att adressen inte fungerar längre, raderar vi den automatiskt.",
            "**Moderingslogg:** sparas även efter att du har lämnat garaget.",
            "**Säkerhetskopior:** de gamla kopiorna byts ut löpande, så det du har raderat försvinner också ur kopiorna - normalt inom ca 6 månader."
          ]
        }
      ]
    },
    {
      "id": "slet",
      "overskrift": "Så raderar du ditt konto",
      "blokke": [
        {
          "type": "p",
          "tekst": "Gå till [Mitt garage](/garage), längst ned: **Lämna garaget**. Skriv RADERA och bekräfta. Det sker direkt:"
        },
        {
          "type": "liste",
          "punkter": [
            "Ditt namn, din profilbild, ditt språk, VIN, anteckningar, e-post, lösenord, inloggningslogg och registreringar för notiser i telefonen raderas.",
            "Du loggas ut på alla enheter.",
            "Din e-postadress kan användas till ett nytt konto senare.",
            "Inlägg, kommentarer, felrapporter och \"jag med\" ligger kvar med \"Ägare\" i stället för ditt namn."
          ]
        },
        {
          "type": "p",
          "tekst": "Har du skrivit något personligt i ett inlägg som du vill få helt borttaget, skriv till oss innan du lämnar garaget."
        }
      ]
    },
    {
      "id": "rettigheder",
      "overskrift": "Dina rättigheter",
      "blokke": [
        {
          "type": "p",
          "tekst": "Du ändrar själv namn, profilbild, bilar, språk och e-post i [Mitt garage](/garage), och du raderar själv ditt konto (se ovan). Vill du se vad vi har sparat om dig, eller invända mot något, skriv till **kontakt@zeekr-garage.dk**. Är du missnöjd kan du klaga till Datatilsynet i Danmark ([datatilsynet.dk](https://www.datatilsynet.dk)) eller till dataskyddsmyndigheten i ditt eget land - i Sverige IMY ([imy.se](https://www.imy.se))."
        }
      ]
    },
    {
      "id": "cookies",
      "overskrift": "Cookies",
      "blokke": [
        {
          "type": "p",
          "tekst": "Vi använder bara cookies som behövs för att sidan ska fungera. Därför finns det ingen cookie-banner."
        },
        {
          "type": "tabel",
          "hoved": [
            "Cookie",
            "Vad den gör",
            "Hur länge"
          ],
          "raekker": [
            [
              "sb-zeekr-garage-auth",
              "Håller dig inloggad",
              "Tills du loggar ut, högst 400 dagar"
            ],
            [
              "zg_sprog",
              "Kommer ihåg språket du har valt",
              "1 år"
            ],
            [
              "__cf_bm (Cloudflare)",
              "Kan sättas för att skilja människor från robotar",
              "30 minuter"
            ]
          ]
        },
        {
          "type": "p",
          "tekst": "Inga statistik-, reklam- eller spårningscookies. Om du slår på notiser lägger webbläsaren in en liten hjälpare (en \"service worker\"). Den visar bara notiserna och öppnar rätt ställe på sidan när du trycker. Den sparar inga sidor eller uppgifter. Dessutom kommer webbläsaren ihåg att du har slagit på notiser på enheten (tillsammans med ett internt kontonummer - inte ditt namn eller din mejladress), så att de kan starta igen av sig själva när du loggar in. Det raderas när du stänger av notiser i Mitt garage. Väljer du \"Inte nu\" vid meddelandet om att använda samma ställe varje gång, kommer webbläsaren ihåg det i 30 dagar. Stänger du rutan om att lägga garaget på hemskärmen, kommer webbläsaren ihåg det i 7 dagar - väljer du \"Visa inte igen\", kommer den ihåg det för alltid. Är du inloggad sparas det också på ditt konto, tillsammans med om du har öppnat garaget från hemskärmen, så att rutan inte kommer tillbaka på dina andra enheter. Väljer du ljus eller mörk skärm kommer webbläsaren ihåg det på enheten. I övrigt sparar vi inget i din webbläsare. För besöksstatistik använder vi Cloudflare Web Analytics. Den använder inga cookies, använder inte din IP-adress för att känna igen dig och följer dig inte mellan sidor eller dagar. Vi ser bara samlade siffror: antal besök, vilka sidor som läses, vilket land och vilken typ av enhet besöket kommer från, och om man kom från t.ex. Google eller Facebook."
        }
      ]
    },
    {
      "id": "billeder",
      "overskrift": "Bilder, videor och plats",
      "blokke": [
        {
          "type": "p",
          "tekst": "När du laddar upp en bild tar vi automatiskt bort den dolda information som kameran sparar i filen, t.ex. GPS-position, tidpunkt och telefonmodell. Själva bilden ändras inte, men mycket stora bilder görs lite mindre. Tänk ändå på vad som syns PÅ bilden, t.ex. registreringsskylt eller husnummer."
        },
        {
          "type": "p",
          "tekst": "När du laddar upp en video gör vi om den till ett vanligt format i mindre storlek, så att den kan spelas upp på alla telefoner. Samtidigt tas den dolda informationen bort, t.ex. GPS-position, tidpunkt och telefonmodell. Ljudet följer med i videon - tänk på vad som kan ses och höras, t.ex. registreringsskyltar, ansikten och samtal."
        }
      ]
    }
  ]
};

const en: PrivatlivTekst = {
  "metaTitel": "Privacy & cookies",
  "titel": "Privacy & cookies",
  "intro": "Zeekr Garage is an unofficial, non-commercial owner community run by a private individual. This page explains in plain English what we store about you, why, and how you delete it.",
  "opdateret": "Last updated: 10 December 2026",
  "sektioner": [
    {
      "id": "bag",
      "overskrift": "Who runs it",
      "blokke": [
        {
          "type": "p",
          "tekst": "Zeekr Garage is run by **Torben Mathiasen** in Denmark. Questions about your data: write to **kontakt@zeekr-garage.dk** or use the [Contact page](/kontakt) (requires login). You are welcome to write in English."
        }
      ]
    },
    {
      "id": "gemmer",
      "overskrift": "What we store",
      "blokke": [
        {
          "type": "liste",
          "punkter": [
            "**Account:** your email and your password. The password is stored encrypted - nobody can read it. Your email is never shown publicly.",
            "**Profile:** display name and, if you add one, a profile picture (public), plus your chosen language.",
            "**Cars:** model and variant (counted in \"me too\" and reports). VIN and notes, if you add them - only you can see those.",
            "**What you write:** threads, replies, fault reports, wishes, comments, images, videos and \"me too\" votes. This is public.",
            "**Private messages:** only visible to the people in the conversation. If someone reports a message, the team can read it.",
            "**Other:** notifications, threads you follow, users you have blocked, event sign-ups and messages sent via Contact.",
            "**Email on replies:** if someone replies in a thread you started, you get an email with the start of the reply - at most one per thread until you have read it. You turn it off in [My garage](/garage) or with the link in the email.",
            "**Notifications on your phone:** if you turn them on in [My garage](/garage), we store for each device: an address that Apple, Google or your browser has given the device (so the notification can reach it), two keys that encrypt the notification, your language, a short label for the device (e.g. \"iphone hjemmeskaerm\" or \"android Chrome\") and when it was registered and last received a notification. We do not store your phone number or the name of your phone.",
            "**Login log:** when you log in, the time and which account are stored - for security. The site itself does not store your IP address - only Cloudflare sees it (see below).",
            "**Moderation:** if the team steps in (e.g. hides a post or gives a warning), an internal log of it is kept."
          ]
        },
        {
          "type": "p",
          "tekst": "We do not store payment details, phone numbers or addresses, and we do not follow what any individual clicks on. We only see combined visitor numbers (see the section on cookies)."
        }
      ]
    },
    {
      "id": "hvorfor",
      "overskrift": "Why",
      "blokke": [
        {
          "type": "liste",
          "punkter": [
            "So you can have an account and take part in the forum and the feedback board.",
            "To collect owners' experiences into reports that can be sent to Zeekr. The reports contain the text of the fault reports, the number of \"me too\" votes and comments with display names - never email, VIN or notes.",
            "To keep the site safe and civil (login log and moderation)."
          ]
        },
        {
          "type": "p",
          "tekst": "We never sell data and we show no ads."
        }
      ]
    },
    {
      "id": "hvor",
      "overskrift": "Where",
      "blokke": [
        {
          "type": "p",
          "tekst": "Everything is stored on our own server in Denmark, except videos (see below). A backup is taken every night, which is also kept by us in Denmark. Translation of posts and processing of videos also happen on the server - the text is not sent to Google or similar services."
        },
        {
          "type": "p",
          "tekst": "These US services help out, so data may be processed outside the EU:"
        },
        {
          "type": "liste",
          "punkter": [
            "**Cloudflare** - all traffic to the site passes through Cloudflare, which protects against attacks. Cloudflare sees your IP address and which pages you visit. Videos from the forum are stored and played from Cloudflare's storage (Cloudflare R2) in the EU.",
            "**Resend** - sends our emails (confirm account, reset password, event updates, replies in your threads). Resend sees your email address and the content of the email.",
            "**Apple's and Google's push services** - only used if you turn on notifications. The notification goes through your phone's own push service: Apple on iPhone, and Google on Android and in Chrome. If you use Firefox or Edge, it goes through Mozilla or Microsoft. The content is encrypted, so they cannot read it. They only see that a notification is sent to your device, and when."
          ]
        },
        {
          "type": "p",
          "tekst": "If a post contains a link with a preview, the image is loaded directly from the other website, which can then see your IP address."
        }
      ]
    },
    {
      "id": "laengde",
      "overskrift": "How long",
      "blokke": [
        {
          "type": "liste",
          "punkter": [
            "**Account, profile, cars, VIN and notes:** until you leave the garage.",
            "**What you have written and your \"me too\" votes:** stay without your name when you leave the garage. A fault report or thread has to make sense to the other owners, and a vote must not disappear from a figure that has been sent to Zeekr.",
            "**Videos:** as long as the post exists. The original file from your phone is deleted as soon as the video has been processed - at the latest after 24 hours.",
            "**Private messages:** stay with the recipient, without your name.",
            "**Notifications, followed threads, blocks and upcoming event sign-ups:** deleted when you leave the garage.",
            "**Messages via Contact:** the text stays, your name and reply address are removed.",
            "**Login log:** deleted when you leave the garage.",
            "**Notifications on your phone:** the device's details are deleted when you turn them off in My garage, when you log out on the device (\"Log out everywhere\" deletes all your devices; if you log in again on the same device, it is registered again automatically), and when you leave the garage. If Apple or Google reports that the address no longer works, we delete it automatically.",
            "**Moderation log:** kept even after you have left the garage.",
            "**Backups:** old copies are replaced continuously, so what you have deleted also disappears from the backups - normally within about 6 months."
          ]
        }
      ]
    },
    {
      "id": "slet",
      "overskrift": "How to delete your account",
      "blokke": [
        {
          "type": "p",
          "tekst": "Go to [My garage](/garage), at the bottom: **Leave the garage**. Type DELETE and confirm. It happens straight away:"
        },
        {
          "type": "liste",
          "punkter": [
            "Your name, profile picture, language, VIN, notes, email, password, login log and registrations for notifications on your phone are deleted.",
            "You are logged out on all devices.",
            "Your email can be used for a new account later.",
            "Posts, comments, fault reports and \"me too\" votes stay, shown as \"Owner\" instead of your name."
          ]
        },
        {
          "type": "p",
          "tekst": "If you have written something personal in a post that you want removed completely, write to us before you leave the garage."
        }
      ]
    },
    {
      "id": "rettigheder",
      "overskrift": "Your rights",
      "blokke": [
        {
          "type": "p",
          "tekst": "You change your name, profile picture, cars, language and email yourself in [My garage](/garage), and you delete your account yourself (see above). If you want to see what we have stored about you, or object to something, write to **kontakt@zeekr-garage.dk**. If you are not satisfied, you can complain to the Danish Data Protection Agency ([datatilsynet.dk](https://www.datatilsynet.dk)) or to the data protection authority in your own country."
        }
      ]
    },
    {
      "id": "cookies",
      "overskrift": "Cookies",
      "blokke": [
        {
          "type": "p",
          "tekst": "We only use cookies that are needed for the site to work. That is why there is no cookie banner."
        },
        {
          "type": "tabel",
          "hoved": [
            "Cookie",
            "What it does",
            "How long"
          ],
          "raekker": [
            [
              "sb-zeekr-garage-auth",
              "Keeps you logged in",
              "Until you log out, at most 400 days"
            ],
            [
              "zg_sprog",
              "Remembers the language you chose",
              "1 year"
            ],
            [
              "__cf_bm (Cloudflare)",
              "May be set to tell people from bots",
              "30 minutes"
            ]
          ]
        },
        {
          "type": "p",
          "tekst": "No statistics, advertising or tracking cookies. If you turn on notifications, your browser installs a small helper (a \"service worker\"). It only shows the notifications and opens the right place on the site when you tap. It stores no pages or data. Your browser also remembers that you have turned on notifications on the device (together with an internal account number - not your name or email), so they can start again by themselves when you log in. This is deleted when you turn notifications off in My garage. If you choose \"Not now\" on the message about using the same place every time, your browser remembers it for 30 days. If you close the box about adding the garage to your home screen, the browser remembers that for 7 days - if you choose \"Don't show again\", it remembers it for good. If you are signed in, it is also saved on your account, along with whether you have opened the garage from the home screen, so the box does not come back on your other devices. If you choose light or dark mode, the browser remembers it on the device. Apart from that, we store nothing in your browser. For visitor statistics we use Cloudflare Web Analytics. It uses no cookies, does not use your IP address to recognise you and does not follow you across pages or days. We only see combined numbers: the number of visits, which pages are read, which country and type of device a visit comes from, and whether people came from, for example, Google or Facebook."
        }
      ]
    },
    {
      "id": "billeder",
      "overskrift": "Images, videos and location",
      "blokke": [
        {
          "type": "p",
          "tekst": "When you upload an image, we automatically remove the hidden information the camera stores in the file, e.g. GPS location, time and phone model. The image itself is not changed, but very large images are made a little smaller. Still think about what can be seen IN the image, e.g. a number plate or house number."
        },
        {
          "type": "p",
          "tekst": "When you upload a video, we convert it to a standard format in a smaller size, so it can be played on all phones. At the same time, the hidden information is removed, e.g. GPS location, time and phone model. The sound is kept in the video - think about what can be seen and heard, e.g. number plates, faces and conversations."
        }
      ]
    }
  ]
};

// P77 N1: nb = engelsk indtil N2. Kan ikke nås, mens norsk er slukket.
// P77 N2: norsk (bokmål). Følger den godkendte danske tekst afsnit for afsnit
// (klage-linjen som sv: Datatilsynet i DK eller eget lands myndighed).
const nb: PrivatlivTekst = {
  "metaTitel": "Personvern & cookies",
  "titel": "Personvern & cookies",
  "intro": "Zeekr Garage er et uoffisielt, ikke-kommersielt eierfellesskap, drevet av en privatperson. Her står det i vanlig språk hva vi lagrer om deg, hvorfor, og hvordan du sletter det.",
  "opdateret": "Sist oppdatert: 10. desember 2026",
  "sektioner": [
    {
      "id": "bag",
      "overskrift": "Hvem står bak",
      "blokke": [
        {
          "type": "p",
          "tekst": "Zeekr Garage drives av **Torben Mathiasen**. Spørsmål om dataene dine: skriv til **kontakt@zeekr-garage.dk** eller via [Kontakt-siden](/kontakt) (krever innlogging)."
        }
      ]
    },
    {
      "id": "gemmer",
      "overskrift": "Hva vi lagrer",
      "blokke": [
        {
          "type": "liste",
          "punkter": [
            "**Konto:** e-postadressen og passordet ditt. Passordet lagres kryptert - ingen kan lese det. E-postadressen vises aldri offentlig.",
            "**Profil:** visningsnavn og ev. profilbilde (offentlig) og språket du har valgt.",
            "**Biler:** modell og variant (teller med i \"meg også\" og rapporter). Understellsnummer (VIN) og notater, hvis du skriver dem - dem kan bare du se.",
            "**Det du skriver:** tråder, svar, feilmeldinger, ønsker, kommentarer, bilder, videoer og \"meg også\"-stemmer. Det er offentlig.",
            "**Private meldinger:** bare synlige for dem i samtalen. Rapporterer noen en melding, kan teamet lese den.",
            "**Annet:** varsler, tråder du følger, brukere du har blokkert, påmeldinger til arrangementer og henvendelser via Kontakt.",
            "**E-post ved svar:** svarer noen i en tråd du har startet, får du en e-post med starten av svaret - maks én per tråd, til du har lest den. Du slår det av i [Min garasje](/garage) eller med lenken i e-posten.",
            "**Varsler på telefonen:** slår du dem på i [Min garasje](/garage), lagrer vi for hver enhet: en adresse som Apple, Google eller nettleseren din har gitt enheten (så varselet kommer fram), to nøkler som krypterer varselet, språket ditt, en kort betegnelse for enheten (f.eks. \"iphone hjemmeskaerm\" eller \"android Chrome\") og når den ble registrert og sist fikk et varsel. Vi lagrer ikke telefonnummer eller telefonens navn.",
            "**Innloggingslogg:** når du logger inn, lagres tidspunkt og hvilken konto - av sikkerhetshensyn. Selve siden lagrer ikke IP-adressen din - den ser bare Cloudflare (se nedenfor).",
            "**Moderering:** griper teamet inn (f.eks. skjuler et innlegg eller gir en advarsel), lagres en intern logg av det."
          ]
        },
        {
          "type": "p",
          "tekst": "Vi lagrer ikke betalingsopplysninger, telefonnummer eller adresse, og vi følger ikke med på hva den enkelte klikker på. Vi ser bare samlede besøkstall (se avsnittet om cookies)."
        }
      ]
    },
    {
      "id": "hvorfor",
      "overskrift": "Hvorfor",
      "blokke": [
        {
          "type": "liste",
          "punkter": [
            "For at du skal kunne ha en konto og være med i forumet og på feedback-tavla.",
            "For å samle eiernes erfaringer i rapporter som kan sendes til Zeekr. Rapportene inneholder innmeldingenes tekst, antall \"meg også\" og kommentarer med visningsnavn - aldri e-post, VIN eller notater.",
            "For å holde siden trygg og ryddig (innloggingslogg og moderering)."
          ]
        },
        {
          "type": "p",
          "tekst": "Vi selger aldri data og viser ingen reklame."
        }
      ]
    },
    {
      "id": "hvor",
      "overskrift": "Hvor",
      "blokke": [
        {
          "type": "p",
          "tekst": "Alt lagres på vår egen server i Danmark, unntatt videoer (se nedenfor). Det tas en sikkerhetskopi hver natt, som også ligger hos oss i Danmark. Også oversettelse av innlegg og behandling av videoer skjer på serveren - teksten sendes ikke til Google eller lignende."
        },
        {
          "type": "p",
          "tekst": "Disse amerikanske tjenestene hjelper til, så data kan bli behandlet utenfor EU/EØS:"
        },
        {
          "type": "liste",
          "punkter": [
            "**Cloudflare** - all trafikk til siden går gjennom Cloudflare, som beskytter mot angrep. Cloudflare ser IP-adressen din og hvilke sider du besøker. Videoer fra forumet lagres og spilles av fra Cloudflares lager (Cloudflare R2) i EU.",
            "**Resend** - sender e-postene våre (bekreft konto, tilbakestill passord, oppdateringer om arrangementer, svar i trådene dine). Resend ser e-postadressen din og innholdet i e-posten.",
            "**Apples og Googles push-tjenester** - brukes bare hvis du slår på varsler. Varselet går gjennom telefonens egen push-tjeneste: Apple på iPhone, og Google på Android og i Chrome. Bruker du Firefox eller Edge, går det gjennom Mozilla eller Microsoft. Innholdet er kryptert, så de kan ikke lese det. De ser bare at et varsel sendes til enheten din, og når."
          ]
        },
        {
          "type": "p",
          "tekst": "Inneholder et innlegg en lenke med forhåndsvisning, hentes bildet direkte fra den andre nettsiden, som da kan se IP-adressen din."
        }
      ]
    },
    {
      "id": "laengde",
      "overskrift": "Hvor lenge",
      "blokke": [
        {
          "type": "liste",
          "punkter": [
            "**Konto, profil, biler, VIN og notater:** til du forlater garasjen.",
            "**Det du har skrevet og dine \"meg også\":** blir stående uten navn når du forlater garasjen. En feilmelding eller tråd skal gi mening for de andre eierne, og en stemme kan ikke forsvinne fra et tall som er sendt til Zeekr.",
            "**Videoer:** så lenge innlegget finnes. Den opprinnelige filen fra telefonen din slettes så snart videoen er behandlet - senest etter et døgn.",
            "**Private meldinger:** blir hos mottakeren, uten navnet ditt.",
            "**Varsler, følginger, blokkeringer og kommende påmeldinger til arrangementer:** slettes når du forlater garasjen.",
            "**Henvendelser via Kontakt:** teksten blir, navnet ditt og svar-e-posten din fjernes.",
            "**Innloggingslogg:** slettes når du forlater garasjen.",
            "**Varsler på telefonen:** enhetens opplysninger slettes når du slår dem av i Min garasje, når du logger ut på enheten (\"Logg ut overalt\" sletter alle enhetene dine; logger du inn igjen på samme enhet, meldes den på igjen av seg selv), og når du forlater garasjen. Svarer Apple eller Google at adressen ikke virker lenger, sletter vi den automatisk.",
            "**Modereringslogg:** lagres også etter at du har forlatt garasjen.",
            "**Sikkerhetskopier:** de gamle kopiene byttes ut fortløpende, så det du har slettet, forsvinner også fra kopiene - typisk innen ca. 6 måneder."
          ]
        }
      ]
    },
    {
      "id": "slet",
      "overskrift": "Slik sletter du kontoen din",
      "blokke": [
        {
          "type": "p",
          "tekst": "Gå til [Min garasje](/garage), nederst: **Forlat garasjen**. Skriv SLETT og bekreft. Det skjer med en gang:"
        },
        {
          "type": "liste",
          "punkter": [
            "Navn, profilbilde, språk, VIN, notater, e-post, passord, innloggingslogg og registreringer for varsler på telefonen slettes.",
            "Du blir logget ut på alle enheter.",
            "E-postadressen din kan brukes til en ny konto senere.",
            "Innlegg, kommentarer, innmeldinger og \"meg også\" blir stående med \"Eier\" i stedet for navnet ditt."
          ]
        },
        {
          "type": "p",
          "tekst": "Har du skrevet noe personlig i et innlegg som du vil ha helt fjernet, så skriv til oss før du forlater garasjen."
        }
      ]
    },
    {
      "id": "rettigheder",
      "overskrift": "Rettighetene dine",
      "blokke": [
        {
          "type": "p",
          "tekst": "Du endrer selv navn, profilbilde, biler, språk og e-post i [Min garasje](/garage), og du sletter selv kontoen din (se ovenfor). Vil du se hva vi har lagret om deg, eller protestere mot noe, så skriv til **kontakt@zeekr-garage.dk**. Er du misfornøyd, kan du klage til Datatilsynet i Danmark ([datatilsynet.dk](https://www.datatilsynet.dk)) eller til personvernmyndigheten i ditt eget land - i Norge Datatilsynet ([datatilsynet.no](https://www.datatilsynet.no))."
        }
      ]
    },
    {
      "id": "cookies",
      "overskrift": "Cookies",
      "blokke": [
        {
          "type": "p",
          "tekst": "Vi bruker bare cookies som er nødvendige for at siden skal virke. Derfor er det ikke noe cookie-banner."
        },
        {
          "type": "tabel",
          "hoved": [
            "Cookie",
            "Hva den gjør",
            "Hvor lenge"
          ],
          "raekker": [
            [
              "sb-zeekr-garage-auth",
              "Holder deg innlogget",
              "Til du logger ut, maks 400 dager"
            ],
            [
              "zg_sprog",
              "Husker språket du har valgt",
              "1 år"
            ],
            [
              "__cf_bm (Cloudflare)",
              "Kan bli satt for å skille mennesker fra roboter",
              "30 minutter"
            ]
          ]
        },
        {
          "type": "p",
          "tekst": "Ingen statistikk-, reklame- eller sporingscookies. Slår du på varsler, legger nettleseren inn en liten hjelper (en \"service worker\"). Den viser bare varslene og åpner riktig sted på siden når du trykker. Den lagrer ingen sider eller data. I tillegg husker nettleseren at du har slått på varsler på enheten (sammen med et internt kontonummer - ikke navnet ditt eller e-posten din), slik at de kan starte igjen av seg selv når du logger inn. Det slettes når du slår av varsler i Min garasje. Velger du \"Ikke nå\" ved beskjeden om å bruke det samme stedet hver gang, husker nettleseren det i 30 dager. Lukker du boksen om å legge garasjen på Hjem-skjermen, husker nettleseren det i 7 dager - velger du \"Ikke vis igjen\", husker den det for alltid. Er du logget inn, lagres det også på kontoen din, sammen med om du har åpnet garasjen fra Hjem-skjermen, slik at boksen ikke kommer igjen på de andre enhetene dine. Velger du lys eller mørk skjerm, husker nettleseren det på enheten. Ellers lagrer vi ingenting i nettleseren din. Til besøksstatistikk bruker vi Cloudflare Web Analytics. Den bruker ingen cookies, bruker ikke IP-adressen din til å kjenne deg igjen og følger deg ikke på tvers av sider eller dager. Vi ser bare samlede tall: antall besøk, hvilke sider som leses, hvilket land og hvilken type enhet besøket kommer fra, og om man kom fra for eksempel Google eller Facebook."
        }
      ]
    },
    {
      "id": "billeder",
      "overskrift": "Bilder, videoer og posisjon",
      "blokke": [
        {
          "type": "p",
          "tekst": "Når du laster opp et bilde, fjerner vi automatisk de skjulte opplysningene som kameraet lagrer i filen, f.eks. GPS-posisjon, tidspunkt og telefonmodell. Selve bildet blir ikke endret, men veldig store bilder blir gjort litt mindre. Tenk likevel over hva som kan ses PÅ bildet, f.eks. bilskilt eller husnummer."
        },
        {
          "type": "p",
          "tekst": "Når du laster opp en video, gjør vi den om til et vanlig format i mindre størrelse, så den kan spilles av på alle telefoner. Samtidig fjernes de skjulte opplysningene, f.eks. GPS-posisjon, tidspunkt og telefonmodell. Lyden er med i videoen - tenk over hva som kan ses og høres, f.eks. bilskilt, ansikter og samtaler."
        }
      ]
    }
  ]
};

export const PRIVATLIV: Record<UiSprog, PrivatlivTekst> = { da, sv, en, nb };
