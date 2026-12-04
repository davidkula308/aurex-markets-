import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.49.1";
import { TronWeb } from "npm:tronweb@6.0.4";

const cors = { "Access-Control-Allow-Origin":"*", "Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods":"POST, OPTIONS" };
const json = (body: unknown, status=200) => new Response(JSON.stringify(body), { status, headers:{...cors,"Content-Type":"application/json"} });
function b64(bytes: Uint8Array) { return btoa(String.fromCharCode(...bytes)); }
async function encryptPrivateKey(privateKey: string, encodedKey: string) {
  const raw = Uint8Array.from(atob(encodedKey), c => c.charCodeAt(0));
  if (raw.length !== 32) throw new Error("AUREX_WALLET_ENCRYPTION_KEY must be base64-encoded 32-byte key material.");
  const key = await crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["encrypt"]);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ciphertext = await crypto.subtle.encrypt({name:"AES-GCM",iv}, key, new TextEncoder().encode(privateKey));
  return { ciphertext:b64(new Uint8Array(ciphertext)), iv:b64(iv) };
}
Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok",{headers:cors});
  if (req.method !== "POST") return json({error:"Method not allowed"},405);
  const url=Deno.env.get("SUPABASE_URL"), anon=Deno.env.get("SUPABASE_ANON_KEY"), service=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !anon || !service) return json({error:"Wallet service is not configured."},503);
  const auth=req.headers.get("Authorization")||"";
  if (!auth.startsWith("Bearer ")) return json({error:"Authentication required."},401);
  const userClient=createClient(url,anon,{global:{headers:{Authorization:auth}}});
  const {data:{user},error:userError}=await userClient.auth.getUser();
  if (userError || !user) return json({error:"Invalid session."},401);
  const admin=createClient(url,service);
  try {
    const body=await req.json();
    const action=String(body.action||"");
    if (action==="get_wallet") {
      const {data,error}=await admin.from("crypto_wallets").select("id,network,asset,address,status,created_at").eq("owner_user_id",user.id).eq("network","tron-nile").eq("asset","USDT").maybeSingle();
      if(error) throw error;
      return json({wallet:data});
    }
    if (action==="create_wallet") {
      const {data:existing,error:readError}=await admin.from("crypto_wallets").select("id,network,asset,address,status,created_at").eq("owner_user_id",user.id).eq("network","tron-nile").eq("asset","USDT").maybeSingle();
      if(readError) throw readError;
      if(existing) return json({wallet:existing,existing:true});
      const encryptionKey=Deno.env.get("AUREX_WALLET_ENCRYPTION_KEY");
      if(!encryptionKey) return json({error:"Wallet encryption key is not configured. Address generation is locked until the operator configures it."},503);
      const tron=new TronWeb({fullHost:"https://nile.trongrid.io"});
      const generated=await tron.createAccount();
      const protectedKey=await encryptPrivateKey(generated.privateKey,encryptionKey);
      const {data:wallet,error:insertError}=await admin.from("crypto_wallets").insert({owner_user_id:user.id,network:"tron-nile",asset:"USDT",address:generated.address.base58,status:"testnet"}).select("id,network,asset,address,status,created_at").single();
      if(insertError) throw insertError;
      const {error:keyError}=await admin.schema("private").from("crypto_wallet_key_material").insert({wallet_id:wallet.id,ciphertext:protectedKey.ciphertext,iv:protectedKey.iv,key_version:1});
      if(keyError){await admin.from("crypto_wallets").delete().eq("id",wallet.id);throw keyError;}
      return json({wallet});
    }
    if (action==="request_withdrawal") {
      const amount=Number(body.amount);
      const destination=String(body.destination_address||"").trim();
      const accountId=String(body.trading_account_id||"");
      const tron=new TronWeb({fullHost:"https://nile.trongrid.io"});
      if(!Number.isFinite(amount)||amount<=0||amount>100000) return json({error:"Enter a valid test withdrawal amount."},400);
      if(!tron.isAddress(destination)) return json({error:"Enter a valid TRON address."},400);
      const {data:account,error:accountError}=await admin.from("trading_accounts").select("id,user_id").eq("id",accountId).eq("user_id",user.id).maybeSingle();
      if(accountError) throw accountError;
      if(!account) return json({error:"Trading account not found."},404);
      const {data:request,error}=await admin.from("crypto_withdrawal_requests").insert({owner_user_id:user.id,trading_account_id:account.id,network:"tron-nile",asset:"USDT",destination_address:destination,amount,status:"awaiting_approval"}).select("id,network,asset,destination_address,amount,status,created_at").single();
      if(error) throw error;
      return json({withdrawal:request,notice:"Testnet withdrawal request recorded. No blockchain transaction has been signed or broadcast."},201);
    }
    return json({error:"Unsupported action."},400);
  } catch(error) {
    return json({error:error instanceof Error?error.message:"Wallet operation failed."},500);
  }
});