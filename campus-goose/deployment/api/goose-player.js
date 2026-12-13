// The first successful play in a browser each UTC day sends an empty POST.
// Count 204 responses to this route in Vercel Observability. No user IDs.
export default function player(req,res){
 res.setHeader('Cache-Control','no-store')
 if(req.method!=='POST'){
  res.setHeader('Allow','POST')
  res.statusCode=405
 }else if(req.headers.origin!=='https://'+req.headers.host||
          req.headers['x-campus-goose']!=='play'||
          Number(req.headers['content-length']??0)!==0){
  res.statusCode=403
 }else{
  res.statusCode=204
 }
 res.end()
}
