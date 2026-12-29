"use client";

import {useEffect} from "react";
import Link from "next/link";

// Preserve bookmarked fragments from the retired library.
export default function LibraryPage(){
  useEffect(()=>{
    const hash=window.location.hash;
    window.location.replace(hash==="#cases" || hash==="#previews" ? "/practice"+hash : hash==="#labs"?"/practice":"/roadmap");
  },[]);
  return <p className="p-6">Continue to the <Link href="/roadmap">roadmap</Link> or <Link href="/practice">practice labs</Link>.</p>;
}
