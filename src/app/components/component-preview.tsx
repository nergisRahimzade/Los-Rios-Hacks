"use client";

import { useState, type ReactNode } from "react";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { Checkbox, CheckboxGroup, Select, TextArea, TextInput } from "@/components/ui/field";
import { StatusBadge, type Status } from "@/components/ui/status-badge";

const colleges = [
  { value: "arc", label: "American River College" },
  { value: "crc", label: "Cosumnes River College" },
  { value: "flc", label: "Folsom Lake College" },
  { value: "scc", label: "Sacramento City College" },
];

const statuses: Status[] = [
  "draft",
  "submitted",
  "received",
  "in_review",
  "accepted",
  "waitlisted",
  "rejected",
];

type DialogKind = "normal" | "error" | "loading";

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-14">
      <h2 className="mb-5 font-display text-3xl font-black text-butter">{title}</h2>
      {children}
    </section>
  );
}

export function ComponentPreview() {
  const [dialog, setDialog] = useState<DialogKind | null>(null);

  function openLoadingDialog() {
    setDialog("loading");
    setTimeout(() => setDialog((kind) => (kind === "loading" ? null : kind)), 2500);
  }

  return (
    <div className="mx-auto w-full max-w-6xl px-5 py-16">
      <h1 className="font-display text-5xl font-black text-butter">Components</h1>
      <p className="mt-3 max-w-prose">
        Point at or tab to anything here to see its hover and focus states.
      </p>

      <Group title="Buttons">
        <div className="flex flex-wrap items-center gap-4">
          <Button>Apply now</Button>
          <Button variant="secondary">Save draft</Button>
          <Button variant="quiet">Cancel</Button>
          <ButtonLink href="/sponsor">Become a sponsor</ButtonLink>
          <Button disabled>Disabled</Button>
          <Button loading>Sending</Button>
        </div>
      </Group>

      <Group title="Inputs and selects">
        <div className="grid gap-6 rounded-3xl bg-mist p-6 text-night sm:grid-cols-2 sm:p-8">
          <TextInput label="Full name" placeholder="Your name" required />
          <TextInput
            label="Email"
            type="email"
            defaultValue="river@"
            error="Enter a full email address, like name@example.com."
          />
          <TextInput label="Username" defaultValue="riverhacker" loading />
          <TextInput label="Event" defaultValue="Los Rios Hacks 2027" disabled />
          <Select label="College" options={colleges} />
          <Select label="College" options={colleges} error="Choose your college." />
          <Select label="College" options={[]} loading />
          <Select label="College" options={colleges} defaultValue="crc" disabled />
          <TextArea label="Why do you want to come?" hint="Two or three sentences is plenty." />
          <TextArea label="Project idea" error="Write at least one sentence." />
          <TextArea label="With a limit" limit={20} value="Six words over the limit" readOnly />
          <Checkbox label="I am 18 or older" />
          <Checkbox label="I am 18 or older" required error="You need to be 18 or older." />
          <CheckboxGroup
            label="Colleges"
            name="colleges"
            options={colleges}
            chosen={["crc"]}
            onToggle={() => {}}
          />
        </div>
      </Group>

      <Group title="Cards">
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <Card title="Plain card">Holds text, and doesn’t react to the pointer.</Card>
          <Card title="Link card" href="/sponsor">
            The whole card opens a page.
          </Card>
          <Card title="Loading card" loading>
            Hidden while loading.
          </Card>
          <Card title="Error card" error="This didn’t load. Refresh to try again.">
            Hidden on error.
          </Card>
          <Card title="Disabled card" href="/sponsor" disabled>
            Not open yet.
          </Card>
        </div>
      </Group>

      <Group title="Status badges">
        <div className="flex flex-wrap gap-3">
          {statuses.map((status) => (
            <StatusBadge key={status} status={status} />
          ))}
          <StatusBadge status="draft" loading />
        </div>
      </Group>

      <Group title="Dialogs">
        <div className="flex flex-wrap gap-4">
          <Button onClick={() => setDialog("normal")}>Open dialog</Button>
          <Button variant="secondary" onClick={() => setDialog("error")}>
            Open with error
          </Button>
          <Button variant="secondary" onClick={openLoadingDialog}>
            Open while sending
          </Button>
        </div>
        <Dialog
          open={dialog !== null}
          onClose={() => setDialog(null)}
          title="Become a sponsor"
          loading={dialog === "loading"}
          error={dialog === "error" ? "Your message didn’t send. Try again." : undefined}
          actions={
            <>
              <Button loading={dialog === "loading"}>Send</Button>
              <Button
                variant="quiet"
                disabled={dialog === "loading"}
                onClick={() => setDialog(null)}
              >
                Cancel
              </Button>
            </>
          }
        >
          <TextInput label="Company" />
        </Dialog>
      </Group>
    </div>
  );
}
