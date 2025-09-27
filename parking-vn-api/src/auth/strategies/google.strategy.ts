import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy, VerifyCallback, StrategyOptions } from 'passport-google-oauth20';
import { UsersService } from '../../users/users.service';

@Injectable()
export class GoogleStrategy extends PassportStrategy(Strategy, 'google') {
  constructor(
    private configService: ConfigService,
    private usersService: UsersService,
  ) {
    const options: StrategyOptions = {
      clientID: configService.get<string>('GOOGLE_CLIENT_ID') || '',
      clientSecret: configService.get<string>('GOOGLE_CLIENT_SECRET') || '',
      callbackURL: configService.get<string>('GOOGLE_CALLBACK_URL') || '',
      scope: ['email', 'profile'],
    };
    
    super(options);
  }

  async validate(
    accessToken: string,
    refreshToken: string,
    profile: any,
    done: VerifyCallback,
  ): Promise<any> {
    try {
      const { id, name, emails, photos } = profile;
      
      // Check if user exists by Google ID or email
      let user = await this.usersService.findByGoogleId(id);
      
      if (!user && emails && emails.length > 0) {
        // Check by email if Google ID not found
        user = await this.usersService.findByEmail(emails[0].value);
        
        if (user) {
          // Link existing account with Google
          await this.usersService.linkGoogleAccount(user.id, id);
        }
      }
      
      if (!user) {
        // Create new user from Google profile
        const email = emails && emails.length > 0 ? emails[0].value : null;
        const displayName = name ? `${name.givenName} ${name.familyName}` : null;
        const avatar = photos && photos.length > 0 ? photos[0].value : null;
        
        user = await this.usersService.createFromGoogle({
          googleId: id,
          email,
          displayName,
          avatar,
          role: 'user', // Default role
        });
      }
      
      const payload = {
        userId: user.id,
        email: user.email,
        role: user.role,
        authMethod: 'google',
      };
      
      done(null, payload);
    } catch (error) {
      done(error, false);
    }
  }
}