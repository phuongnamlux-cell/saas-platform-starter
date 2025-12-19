import { Module } from '@nestjs/common';
import { OrgsController } from './orgs.controller.js';
import { OrgsService } from './orgs.service.js';
import { MembersController } from './members.controller.js';
import { MembersService } from './members.service.js';
import { InvitesController } from './invites.controller.js';
import { InvitesService } from './invites.service.js';

@Module({
  controllers: [OrgsController, MembersController, InvitesController],
  providers: [OrgsService, MembersService, InvitesService],
  exports: [OrgsService, MembersService, InvitesService],
})
export class OrgsModule {}
