import {createHmac,randomBytes} from 'node:crypto'
import {speakerIdBytes} from '../src/rules.js'
import {CampusRoom} from '../shared/room.js'

export class Room extends CampusRoom {
 constructor(report){
  const salt=randomBytes(32)
  super(report,token=>createHmac('sha256',salt).update(token).digest('hex').slice(0,speakerIdBytes))
 }
}
