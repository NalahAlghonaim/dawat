"use client";
import { use } from "react";
import { RSVPForm } from "../../../components/RSVPForm";
export default function RSVP({ params }: { params: Promise<{ id: string }> }) {
  return <RSVPForm id={use(params).id} />;
}
