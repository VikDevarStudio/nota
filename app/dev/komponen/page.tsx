import { X } from "@phosphor-icons/react/ssr";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import {
  BawaPulangBadge,
  Button,
  Field,
  IconButton,
  Panel,
  Pill,
  Stamp,
  TabBar,
  TableBadge,
  TearLine,
  TicketCard,
  TopBar,
  customerTabs,
  ownerTabs,
} from "@/components/ui";
import { formatRupiah } from "@/lib/format";
import { ChipDemo, DialogDemo, StepperDemo, ToggleDemo } from "./interactive";

export const metadata: Metadata = { title: "Komponen" };

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="font-display text-section font-bold">{title}</h2>
      {children}
    </section>
  );
}

export default function KomponenPage() {
  return (
    <>
      <div className="min-h-0 flex-1 overflow-y-auto">
        <TopBar title="Komponen" backHref="/" />
        <div className="flex flex-col gap-8 px-4 pb-8">
          <Section title="Button">
            <div className="flex flex-col gap-3">
              <Button fullWidth>Saya sudah bayar</Button>
              <Button variant="secondary" fullWidth>
                Ganti metode
              </Button>
              <Button variant="dark" fullWidth>
                Bayar sekarang
              </Button>
              <Button variant="destructive" fullWidth>
                Batalkan pesanan
              </Button>
              <Button fullWidth disabled>
                Tidak tersedia
              </Button>
              <Button size="compact">Terima pesanan</Button>
              <Button href="/" variant="secondary" size="compact">
                Tautan (Link)
              </Button>
              <div className="flex gap-3">
                <IconButton aria-label="Tutup">
                  <X size={24} />
                </IconButton>
              </div>
            </div>
          </Section>

          <Section title="Stamp dan pill">
            <div className="flex flex-wrap items-center gap-3">
              <Stamp tone="ok">Lunas</Stamp>
              <Stamp tone="ok">Selesai</Stamp>
              <Stamp tone="error">Belum bayar</Stamp>
              <Stamp tone="error">Habis</Stamp>
              <Stamp tone="error" rotate>
                Dibatalkan
              </Stamp>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Pill kind="baru">Baru</Pill>
              <Pill kind="diproses">Diproses</Pill>
              <Pill kind="menunggu">Menunggu</Pill>
              <Pill kind="buka">Buka</Pill>
            </div>
          </Section>

          <Section title="Table badge">
            <div className="flex flex-wrap items-end gap-3">
              <TableBadge number={12} />
              <TableBadge number={12} size="lg" />
              <BawaPulangBadge />
            </div>
          </Section>

          <Section title="Ticket card">
            <TicketCard href="/" image={{ src: "/photos/warung-bu-tini-cover.jpg", alt: "Warung Bu Tini" }}>
              <h3 className="font-display text-sub font-semibold">Warung Bu Tini</h3>
              <p className="text-small text-ink-2">Masakan rumahan · 350 m</p>
              <p className="mt-1 text-caption font-medium text-ok">Buka sampai 22.00</p>
            </TicketCard>
            <TicketCard>
              <div className="flex items-center justify-between">
                <span className="num text-body">A-0412</span>
                <Stamp tone="error">Belum bayar</Stamp>
              </div>
              <div className="mt-3 flex items-center justify-between text-body">
                <span>Nasi Ayam Penyet</span>
                <span className="num">{formatRupiah(28000)}</span>
              </div>
            </TicketCard>
            <div className="rounded-ticket bg-white shadow-l2">
              <div className="p-4 text-body">Tear line di atas kartu putih</div>
              <TearLine />
              <div className="p-4 text-body">Total</div>
            </div>
          </Section>

          <Section title="Toggle">
            <ToggleDemo />
          </Section>

          <Section title="Stepper">
            <StepperDemo />
          </Section>

          <Section title="Chip">
            <ChipDemo />
          </Section>

          <Section title="Field">
            <Field label="Nama" placeholder="Nama lengkap" />
            <Field label="Nomor telepon" defaultValue="0812" error="Nomor telepon tidak valid" />
            <Field label="Kode meja" defaultValue="12" disabled />
          </Section>

          <Section title="Panel">
            <Panel>
              <p className="text-body font-semibold">Pembayaran masuk</p>
              <p className="text-small text-ink-2">Meja 12 · Order A-0412</p>
            </Panel>
          </Section>

          <Section title="Dialog">
            <DialogDemo />
          </Section>

          <Section title="Tab bar">
            <div className="overflow-hidden rounded-panel shadow-l1">
              <TabBar items={ownerTabs} activeHref="/owner/pesanan" className="static!" />
            </div>
          </Section>
        </div>
      </div>
      <TabBar items={customerTabs} activeHref="/jelajah" />
    </>
  );
}
