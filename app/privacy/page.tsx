import React from "react";

export default function PrivacyPage() {
  return (
    <div className="max-w-md mx-auto p-4 pt-20 pb-32 text-white">
      <h1 className="text-2xl font-bold mb-4">Datenschutzerklärung</h1>
      <p className="mb-2 text-sm text-gray-500">
        Letzte Aktualisierung: 1. Januar 2027
      </p>
      <h2 className="text-lg font-semibold mt-4 mb-2">1. Überblick</h2>
      <p>
        Bahnhofjaeger ist eine mobile Progressive Web App (PWA) zum Sammeln von
        Bahnhöfen. Deine Privatsphäre ist uns wichtig. Die App funktioniert
        offline und speichert deine Sammlung ausschließlich lokal auf deinem
        Gerät.
      </p>
      <h2 className="text-lg font-semibold mt-4 mb-2">
        2. Welche Daten werden gespeichert?
      </h2>
      <ul className="list-disc ml-6 mb-2">
        <li>
          Stationsdaten, deine Sammlung und Statistiken werden nur lokal im
          Browser gespeichert. Auch geladene Seiten und Kartenteile bleiben dort
          zwischengespeichert.
        </li>
        <li>
          Deine Sammlung wird nicht an uns oder Dritte übertragen. Beim Laden der
          App, der Karte und der Bahnhofsinfos werden technische Daten wie deine
          IP-Adresse übertragen, siehe Abschnitt 3.
        </li>
        <li>Es ist keine Registrierung oder Anmeldung erforderlich.</li>
        <li>Es gibt keine Analyse- oder Werbedienste.</li>
      </ul>
      <h2 className="text-lg font-semibold mt-4 mb-2">
        3. Drittanbieter-Dienste
      </h2>
      <p>
        Die App liegt auf Servern von Vercel. Beim Laden der App erhält Vercel
        deine IP-Adresse und technische Angaben zu deinem Browser. Weitere
        Informationen findest du in der{" "}
        <a
          href="https://vercel.com/legal/privacy-policy"
          target="_blank"
          rel="noopener noreferrer"
          className="underline text-blue-600"
        >
          Datenschutzerklärung von Vercel
        </a>
        .
      </p>
      <p className="mt-2">
        Öffnest du die Karte, werden Kartendaten von MapTiler geladen. Dabei
        erhält MapTiler deine IP-Adresse, den angezeigten Kartenausschnitt und
        eine zufällige Sitzungskennung. Weitere Informationen findest du in der{" "}
        <a
          href="https://www.maptiler.com/privacy-policy/"
          target="_blank"
          rel="noopener noreferrer"
          className="underline text-blue-600"
        >
          MapTiler Datenschutzerklärung
        </a>
        .
      </p>
      <p className="mt-2">
        Öffnest du auf der Karte die Infos zu einem Bahnhof, wird seine Adresse
        bei OpenStreetMap (Nominatim) abgefragt. Dabei werden deine IP-Adresse
        und die Koordinaten des Bahnhofs übermittelt. Das gilt auch, wenn du dort
        auf „Karte öffnen“ tippst und die Seite von OpenStreetMap aufrufst.
        Weitere Informationen
        findest du in der{" "}
        <a
          href="https://osmfoundation.org/wiki/Privacy_Policy"
          target="_blank"
          rel="noopener noreferrer"
          className="underline text-blue-600"
        >
          Datenschutzerklärung der OpenStreetMap Foundation
        </a>
        .
      </p>
      <h2 className="text-lg font-semibold mt-4 mb-2">
        4. Offline-Funktionalität
      </h2>
      <p>
        Nach dem ersten Besuch ist die App offline nutzbar. Nur die Karte
        braucht eine Internetverbindung.
      </p>
      <h2 className="text-lg font-semibold mt-4 mb-2">5. Daten löschen</h2>
      <p>
        Du kannst jederzeit die Browserdaten löschen, um alle App-Daten von
        deinem Gerät zu entfernen.
      </p>
      <h2 className="text-lg font-semibold mt-4 mb-2">6. Änderungen</h2>
      <p>
        Bei Änderungen an der App wird diese Datenschutzerklärung entsprechend
        aktualisiert. Die jeweils aktuelle Version findest du immer auf dieser
        Seite.
      </p>
      <h2 className="text-lg font-semibold mt-4 mb-2">7. Kontakt</h2>
      <p>
        Bei Fragen zum Datenschutz kontaktiere uns über die Projektseite oder
        den App Store Eintrag.
      </p>
    </div>
  );
}
