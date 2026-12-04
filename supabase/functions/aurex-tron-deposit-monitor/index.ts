import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.49.1";
const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{"Content-Type":"application/json"}});
Deno.serve(async(req:Request)=>{
  if(req.method!=="POST") return json({error:"Method not allowed"},405);
  const expected=Deno.env.get("AUREX_WALLET_MONITOR_SECRET");
  if(!expected || req.headers.get("x-monitor-secret")!==expected) return json({error:"Unauthorized monitor request."},401);
  const url=Deno.env.get("SUPABASE_URL"),service=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const tokenContract=Deno.env.get("TRON_NILE_USDT_CONTRACT");
  if(!url||!service||!tokenContract) return json({error:"Monitor is not configured. Set TRON_NILE_USDT_CONTRACT and monitor secret."},503);
  const db=createClient(url,service);
  const {data:wallets,error}=await db.from("crypto_wallets").select("id,owner_user_id,address").eq("network","tron-nile").eq("asset","USDT").eq("status","testnet");
  if(error) return json({error:error.message},500);
  let scanned=0,credited=0,ignored=0;
  for(const wallet of wallets||[]){
    const endpoint="https://nile.trongrid.io/v1/accounts/"+encodeURIComponent(wallet.address)+"/transactions/trc20?only_confirmed=true&limit=200&contract_address="+encodeURIComponent(tokenContract);
    const response=await fetch(endpoint);
    if(!response.ok) continue;
    const payload=await response.json();
    for(const transfer of payload.data||[]){
      if(String(transfer.to||"").toLowerCase()!==wallet.address.toLowerCase()) continue;
      if(String(transfer.token_info?.address||"").toLowerCase()!==tokenContract.toLowerCase()) continue;
      const decimals=Number(transfer.token_info?.decimals??6);
      const amount=Number(transfer.value)/Math.pow(10,decimals);
      if(!Number.isFinite(amount)||amount<=0) continue;
      scanned++;
      const eventIndex=Number(transfer.event_index??0);
      const {data:already}=await db.from("crypto_deposit_events").select("id").eq("network","tron-nile").eq("tx_hash",transfer.transaction_id).eq("event_index",eventIndex).maybeSingle();
      if(already){ignored++;continue;}
      const {data:account}=await db.from("trading_accounts").select("id").eq("user_id",wallet.owner_user_id).in("status",["active","pending"]).order("created_at",{ascending:true}).limit(1).maybeSingle();
      if(!account){ignored++;continue;}
      const {data:ledger}=await db.from("ledger_accounts").select("id").eq("trading_account_id",account.id).maybeSingle();
      const {data:system}=await db.from("ledger_accounts").select("id").eq("code","ASSET-CRYPTO-TRON-USDT-TEST").single();
      if(!ledger||!system){ignored++;continue;}
      const {data:event,error:eventError}=await db.from("crypto_deposit_events").insert({wallet_id:wallet.id,owner_user_id:wallet.owner_user_id,network:"tron-nile",asset:"USDT",tx_hash:transfer.transaction_id,event_index:eventIndex,amount,confirmations:1,status:"confirmed"}).select("id").single();
      if(eventError){ignored++;continue;}
      const {data:ledgerTx,error:postError}=await db.rpc("post_ledger_transaction",{p_reference:"TRON-TEST-DEPOSIT-"+transfer.transaction_id+"-"+eventIndex,p_idempotency_key:"tron-test-deposit:"+transfer.transaction_id+":"+eventIndex,p_description:"Confirmed TRON Nile testnet USDT deposit",p_entries:[{ledger_account_id:system.id,side:"debit",amount,currency:"USD"},{ledger_account_id:ledger.id,side:"credit",amount,currency:"USD"}],p_metadata:{network:"tron-nile",asset:"USDT",tx_hash:transfer.transaction_id,testnet:true}});
      if(postError){await db.from("crypto_deposit_events").delete().eq("id",event.id);ignored++;continue;}
      await db.from("crypto_deposit_events").update({status:"credited",ledger_transaction_id:ledgerTx,credited_at:new Date().toISOString()}).eq("id",event.id);
      credited++;
    }
  }
  return json({network:"tron-nile",wallets_scanned:(wallets||[]).length,transfers_scanned:scanned,credited,ignored,testnet_only:true});
});