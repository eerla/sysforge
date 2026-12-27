"use client";

import Link from "next/link";
import {useEffect} from "react";
import {legacyLabDestination} from "@/components/learning/legacyNavigation";

export default function LabPath(){
  useEffect(()=>{window.location.replace(legacyLabDestination(window.location.hash))},[]);
  return <p className="p-6">Continue to <Link href="/practice">Labs and progress</Link>.</p>;
}
