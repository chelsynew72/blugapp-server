import { Injectable, NotFoundException, ForbiddenException, BadRequestException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Post, PostDocument } from './schemas/post.schema';
import { CreatePostDto } from './dto/create-post.dto';
import { UpdatePostDto } from './dto/update-post.dto';

@Injectable()
export class PostService {
  constructor(@InjectModel(Post.name) private postModel: Model<PostDocument>) {}

  // ==========================================================
  // UTILITY: SLUG GENERATION
  // ==========================================================
  /**
   * Converts a title into a URL-friendly slug.
   * @param title The post title.
   * @returns The generated slug string.
   */
  private generateSlug(title: string): string {
    // Simple slugification: lowercase, replace non-alphanumeric with '-', remove leading/trailing '-'
    return title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  // ==========================================================
  // PROTECTED WRITE OPERATIONS (Requires JwtAuthGuard)
  // ==========================================================

  /**
   * Creates a new post for an authenticated user.
   * Links the post to the authenticated user ID.
   */
  async create(userId: string, createPostDto: CreatePostDto): Promise<Post> {
    const slug = this.generateSlug(createPostDto.title);

    // 1. Check if a post with this slug already exists to ensure uniqueness
    const existingPost = await this.postModel.findOne({ slug }).exec();
    if (existingPost) {
      throw new BadRequestException('A post with this title already exists. Please choose a different title.');
    }

    const newPost = new this.postModel({
      ...createPostDto,
      slug,
      author: userId, // Link the post to the authenticated user ID
    });
    
    return newPost.save();
  }

  /**
   * Updates a post, enforcing that only the author can make the change.
   */
  async update(
    postId: string,
    userId: string, // User making the request
    updatePostDto: UpdatePostDto,
  ): Promise<Post> {
    const post = await this.postModel.findById(postId).exec();

    if (!post) {
      throw new NotFoundException(`Post with ID ${postId} not found.`);
    }

    // AUTHORIZATION CHECK: Ensure the authenticated user is the author
    if (post.author.toString() !== userId) {
      throw new ForbiddenException('You are not authorized to update this post.');
    }
    
    // If the title is being updated, regenerate the slug
    if (updatePostDto.title && updatePostDto.title !== post.title) {
      updatePostDto['slug'] = this.generateSlug(updatePostDto.title);
    }

    // Use findByIdAndUpdate to perform the update
    const updatedPost = await this.postModel.findByIdAndUpdate(
      postId, 
      updatePostDto, 
      { new: true } // Returns the updated document
    ).exec();
    
    if (!updatedPost) {
        throw new NotFoundException(`Post with ID ${postId} could not be updated.`);
    }

    return updatedPost;
  }

  /**
   * Deletes a post, enforcing that only the author can delete it.
   */
  async remove(postId: string, userId: string): Promise<void> {
    const post = await this.postModel.findById(postId).exec();

    if (!post) {
      throw new NotFoundException(`Post with ID ${postId} not found.`);
    }

    // AUTHORIZATION CHECK: Ensure the authenticated user is the author
    if (post.author.toString() !== userId) {
      throw new ForbiddenException('You are not authorized to delete this post.');
    }

    await this.postModel.deleteOne({ _id: postId }).exec();
  }

  // ==========================================================
  // PUBLIC READ OPERATIONS (No Auth Required)
  // ==========================================================

  /**
   * Fetches all published posts, populating the author field.
   */
  async findAllPublished(): Promise<Post[]> {
    return this.postModel
      .find({ isPublished: true }) // Only get published posts
      .populate('author', 'email') // Replace author ID with actual User object (only email field)
      .sort({ createdAt: -1 }) // Sort by most recent
      .exec();
  }

  /**
   * Fetches a single published post by its slug.
   */
  async findOneBySlug(slug: string): Promise<Post> {
    const post = await this.postModel
      .findOne({ slug, isPublished: true }) // Find by slug AND ensure it's published
      .populate('author', 'email')
      .exec();

    if (!post) {
      throw new NotFoundException(`Post with slug "${slug}" not found or is not published.`);
    }
    
    return post;
  }

  // ==========================================================
  // AUTHOR-SPECIFIC READ OPERATIONS (Requires JwtAuthGuard)
  // ==========================================================

  /**
   * Fetches all posts (published and drafts) belonging to a specific author.
   * This is useful for the user's dashboard view.
   */
  async findAllByAuthor(userId: string): Promise<Post[]> {
    return this.postModel
      .find({ author: userId }) // Find all posts linked to this author ID
      .sort({ createdAt: -1 })
      .exec();
  }
}