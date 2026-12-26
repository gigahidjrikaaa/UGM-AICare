import Link from "next/link";
import { EMERGENCY_DISPATCH, SEJIWA, UGM_CRISIS_CENTER } from "@/lib/crisisContacts";

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-transparent pt-24 pb-16 px-4">
      <div className="mx-auto max-w-3xl text-white">
        <h1 className="text-3xl font-bold mb-2">Ketentuan Layanan</h1>
        <p className="text-white/60 text-sm mb-10">
          Terakhir diperbarui: November 2026
        </p>

        <div className="space-y-8 text-white/80 leading-relaxed">
          <section>
            <h2 className="text-xl font-semibold text-white mb-3">Tentang platform ini</h2>
            <p>
              UGM-AICare adalah platform dukungan kesehatan mental untuk mahasiswa Universitas Gadjah Mada.
              Platform ini menggabungkan percakapan dengan asisten AI (Aika), jurnal dan check-in, serta jalur
              eskalasi ke layanan dukungan kampus. Platform ini dikembangkan sebagai proyek penelitian mahasiswa
              dan bukan layanan medis resmi universitas.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">Bukan pengganti pertolongan profesional</h2>
            <p>
              Aika adalah AI, bukan profesional kesehatan mental. Saran yang diberikan tidak dijamin akurat dan
              bukan diagnosis atau terapi. Jika kamu berada dalam kondisi darurat atau berisiko menyakiti diri
              sendiri atau orang lain, segera hubungi layanan darurat{" "}
              <a href={EMERGENCY_DISPATCH.telHref} className="text-[#FFCA40] hover:underline">
                {EMERGENCY_DISPATCH.displayPhone}
              </a>
              , SEJIWA{" "}
              <a
                href={SEJIWA.telHref}
                aria-label={`${SEJIWA.displayPhone} (${SEJIWA.extensionHintId})`}
                className="text-[#FFCA40] hover:underline"
              >
                {SEJIWA.displayPhone}
              </a>{" "}
              ({SEJIWA.extensionHintId}), atau {UGM_CRISIS_CENTER.title} di{" "}
              <a href={UGM_CRISIS_CENTER.telHref} className="text-[#FFCA40] hover:underline">
                {UGM_CRISIS_CENTER.displayPhone}
              </a>
              . Jangan bergantung pada platform ini untuk penanganan darurat.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">Akun</h2>
            <p>
              Kamu perlu akun untuk menggunakan fitur utama platform. Gunakan identitas aslimu, jaga kerahasiaan
              kata sandi, dan jangan gunakan platform untuk menyalahgunakan atau membahayakan pengguna lain.
              Akses bisa dibatasi sesuai program atau kebijakan UGM yang berlaku.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">Data dan privasi</h2>
            <p>
              Cara kami mengumpulkan, melindungi, dan membatasi penggunaan datamu dijelaskan di halaman{" "}
              <Link href="/about/privacy" className="text-[#FFCA40] hover:underline">
                Privasi &amp; Keamanan
              </Link>
              . Intinya: pengumpulan data diminimalkan, informasi yang membedakan identitas disamarkan secara
              otomatis, dan berbagi data dengan konselor hanya terjadi dengan persetujuanmu. Kamu dapat meminta
              penghapusan data.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">Token dan lencana</h2>
            <p>
              Misi, token $CARE, dan lencana on-chain adalah fitur motivasi, bukan instrumen finansial. Token tidak
              dapat ditukar dengan uang dan tidak menjanjikan keuntungan apa pun. Fitur ini opsional; dukungan
              inti platform tetap berfungsi tanpa menghubungkan dompet.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">Tanpa jaminan</h2>
            <p>
              Platform disediakan apa adanya sebagai bagian dari proyek penelitian. Kami berupaya menjaga keamanan
              dan ketersediaan, tetapi tidak menjamin layanan bebas gangguan atau kesalahan. Fitur dapat berubah
              atau dihentikan seiring perkembangan penelitian.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">Kontak</h2>
            <p>
              Pertanyaan tentang ketentuan ini bisa disampaikan melalui Aika di dalam aplikasi, atau melalui{" "}
              <a
                href="https://github.com/gigahidjrikaaa/UGM-AICare"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#FFCA40] hover:underline"
              >
                repositori GitHub
              </a>{" "}
              proyek ini.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
