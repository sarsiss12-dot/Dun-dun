import type { Database } from '../persistence/database.js'
import type { ExpeditionState } from '../persistence/expedition-state.js'

export class ExpeditionJournal {
  private writing?:Promise<boolean>
  private failed=false
  private sealed=false
  private latest?:ExpeditionState
  private at=0
  constructor(private database:Database, private owner:string, private revision=0) {}
  get blocked(){return this.failed||!this.revision}
  get complete(){return this.sealed}
  shouldWrite(now:number){return !this.sealed && !this.writing && now-this.at>=2_000}
  save(state:ExpeditionState):Promise<boolean>{
    if(this.sealed) return Promise.resolve(true)
    this.latest=state
    if(this.writing)return this.writing
    this.writing=this.flush().finally(()=>{this.writing=undefined})
    return this.writing
  }
  private async flush(){
    while(this.latest){
      const state=this.latest
      this.latest=undefined
      try{
        this.revision=await this.database.call('checkpoint',this.owner,this.revision,state)
        this.failed=false
        this.at=Date.now()
        if(state.result!=='active'){this.sealed=true;this.latest=undefined}
      }catch{
        this.failed=true
        this.at=Date.now()
        return false
      }
    }
    return true
  }
  async release(id:string){
    await this.writing
    if(this.revision) await this.database.call('releaseExpedition',this.owner,id).catch(()=>undefined)
  }
}
