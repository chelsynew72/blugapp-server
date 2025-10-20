import { 
  Controller, 
  Get, 
  Post as HttpPost, 
  Body, 
  Param, 
  Put, 
  Delete, 
  UseGuards, 
  Req, 
  HttpCode, 
  HttpStatus 
} from '@nestjs/common';
import { PostService } from './post.service';
import { CreatePostDto } from './dto/create-post.dto';
import { UpdatePostDto } from './dto/update-post.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

// Extend Express Request to include user data from JWT
interface AuthenticatedRequest extends Express.Request {
  user: {
    _id: string;
    email: string;
  };
}

@Controller('posts')
export class PostController {
  constructor(private readonly postService: PostService) {}

 
  // 1. PUBLIC ENDPOINTS (Read Access)
 

  /**
   * GET /posts
   * Returns all posts where isPublished = true
   */
  @Get()
  async findAllPublished() {
    return this.postService.findAllPublished();
  }

  /**
   * GET /posts/:slug
   * Returns one published post by its slug
   */
  @Get(':slug')
  async findOneBySlug(@Param('slug') slug: string) {
    return this.postService.findOneBySlug(slug);
  }

  
  // 2. PROTECTED ENDPOINTS (Write Access - Requires Auth)
  

  /**
   * POST /posts
   * Create a new post (only for authenticated users)
   */
  @UseGuards(JwtAuthGuard)
  @HttpPost()
  @HttpCode(HttpStatus.CREATED)
  async create(
    @Body() createPostDto: CreatePostDto,
    @Req() req: AuthenticatedRequest,
  ) {
    const userId = req.user._id;
    return this.postService.create(userId, createPostDto);
  }

  /**
   * PUT /posts/:id
   * Update a post (only if the current user is the author)
   */
  @UseGuards(JwtAuthGuard)
  @Put(':id')
  async update(
    @Param('id') id: string,
    @Body() updatePostDto: UpdatePostDto,
    @Req() req: AuthenticatedRequest,
  ) {
    const userId = req.user._id;
    return this.postService.update(id, userId, updatePostDto);
  }

  /**
   * DELETE /posts/:id
   * Delete a post (only if the current user is the author)
   */
  @UseGuards(JwtAuthGuard)
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(
    @Param('id') id: string,
    @Req() req: AuthenticatedRequest,
  ) {
    const userId = req.user._id;
    return this.postService.remove(id, userId);
  }
}
