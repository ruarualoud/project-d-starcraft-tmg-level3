import React, {createContext, useContext, useLayoutEffect, useMemo, useSyncExternalStore} from 'react';
import {createRegistry,createTableBridge,readTable} from '../../../../packages/client-domain/interaction-registry-v1.mjs';

type Goal = {id:string;focus:string;text:string;rule:string};
type Reader = ReturnType<typeof readTable>;
const Bridge=createContext<ReturnType<typeof createTableBridge>|null>(null);
const Registry=createContext<ReturnType<typeof createRegistry>|null>(null);
const Read=createContext<Reader|null>(null);
const Highlight=createContext('');
type Location = React.MutableRefObject<React.RefObject<unknown> | null>;
const LocationContext=createContext<Location|null>(null);

// Scrolling is a player request. This ref never reaches the evidence reader.
export function useGuidedLocation(guided:boolean,external?:React.RefObject<unknown>) {
  const current=useContext(LocationContext);
  const local=React.useRef<unknown>(null);
  const anchor=external ?? local;
  useLayoutEffect(()=>{
    if (!guided || !current)return;
    current.current=anchor;
    return ()=>{if(current.current===anchor)current.current=null;};
  },[current,anchor,guided]);
  return React.useCallback((node:unknown)=>{local.current=node;},[]);
}
export function useLocateInteraction() {
  const location=useContext(LocationContext);
  return ()=>{
    const element=location?.current?.current as HTMLElement|undefined;
    element?.scrollIntoView?.({block:'center',inline:'nearest'});
  };
}
export const useTableBridge=()=>useContext(Bridge);
export const useTableReader=()=>useContext(Read);

export function TableUIProvider({children}:React.PropsWithChildren) {
  const bridge=useMemo(createTableBridge,[]);
  return <Bridge.Provider value={bridge}>{children}</Bridge.Provider>;
}

export function InteractionSurface({scope,revision,goal,enabled,highlight,result,children}:React.PropsWithChildren<{
  scope:string;revision:number;goal:Goal;enabled:boolean;highlight:boolean;result:string;
}>) {
  const location=React.useRef<React.RefObject<unknown>|null>(null);
  const registry=useMemo(createRegistry,[scope,revision,enabled]);
  const bridge=useTableBridge();
  const rows=useSyncExternalStore(registry.subscribe,registry.snapshot,registry.snapshot);
  const reader=useMemo(()=>readTable(goal,rows,revision,result),[goal,rows,revision,result]);
  useLayoutEffect(()=>{
    if(!enabled || !bridge)return;
    const disconnect=bridge.connect(scope,reader);
    return ()=>{disconnect();};
  },[scope,enabled,bridge,reader]);
  return <Registry.Provider value={enabled?registry:null}>
    <Read.Provider value={reader}>
      <Highlight.Provider value={enabled && highlight?reader.read_current_step().focus:''}>
        <LocationContext.Provider value={location}>{children}</LocationContext.Provider>
      </Highlight.Provider>
    </Read.Provider>
  </Registry.Provider>;
}

// Hidden but still mounted children (e.g. the action list under a preview)
// must not advertise controls. Unmounting removes exactly the owning instance.
export function VisibleInteractions({visible,children}:React.PropsWithChildren<{visible:boolean}>) {
  const parent=useContext(Registry);
  return <Registry.Provider value={visible?parent:null}>{children}</Registry.Provider>;
}

export function useInteraction(key?:string,label='',disabled=false,id?:string,order=0,reason='') {
  const registry=useContext(Registry);
  const focus=useContext(Highlight);
  useLayoutEffect(()=>{
    if (!registry || !key) return;
    return registry.mount({key,label,disabled,id,order,reason});
  },[registry,key,label,disabled,id,order,reason]);
  return !!registry && !!key && focus===key && !disabled;
}

export function MapInteraction({id,disabled=false,anchor}:{id?:string;disabled?:boolean;anchor?:React.RefObject<unknown>}) {
  const guided=useInteraction(id==='target'||id==='point'?'form:map':id?'map':undefined,'',disabled,id,-2);
  useGuidedLocation(guided,anchor);
  return null;
}
