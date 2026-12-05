import { Component, EventEmitter, inject, Output } from '@angular/core';
import { RouterLink} from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '@shared/services/auth.service';
import { PostService } from '@shared/services/post.service';
import { ChunkedUploadService, ChunkedUploadProgress } from '@shared/services/chunked-upload.service';

@Component({
  selector: 'app-create-post',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <!-- Create Post Bar — only visible when logged in -->
    @if (auth.isLoggedIn()) {
      <div class="create-bar">
      @if(isAdmin) {
      <select [(ngModel)]="selectedType" class="type-select" (change)="onTypeChange()">
          <option value="">Select post type...</option>
          <option value="devotional">Mass Readings</option>
           <option value="video">Video</option>
          <option value="general">General Posts</option>  
        </select>
    }
    @if(isModerator){
      <select [(ngModel)]="selectedType" class="type-select" (change)="onTypeChange()">
          <option value="">Select post type...</option>
          <option value="devotional">Mass Readings</option>
           <option value="general">General Posts</option>
          <option value="video">Video</option>  
        </select>
    } @else {
      <select [(ngModel)]="selectedType" class="type-select" (change)="onTypeChange()">
          <option value="">Select post type...</option>
    
           <option value="general">General Posts</option>
            
        </select>
    }
   
        <button class="create-btn bg-success" [disabled]="!selectedType" (click)="toggleForm()">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
               stroke="currentColor" stroke-width="2.5" stroke-linecap="round">
            <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
          </svg>
          Create Post
        </button>
      </div>

      <!-- ===== FORM AREA (slides down) ===== -->
      @if (showForm) {
        <div class="form-panel">
          <div class="form-header">
            <h4>
              @switch (selectedType) {
                @case ('devotional') { Write Mass Readings }
                @case ('video') { Publish a Video or Record a Reel (10 min. max)}
                @case ('general') { Create a Post }
              }
            </h4>
            <button class="close-btn" (click)="showForm = false" title="Close">&times;</button>
          </div>

          @if (successMsg) { <div class="msg msg-success">{{ successMsg }}</div> }
          @if (errorMsg) { <div class="msg msg-error">{{ errorMsg }}</div> }

          <!-- ==================== DEVOTIONAL FORM ==================== -->
          @if (selectedType === 'devotional') {
            <form (ngSubmit)="submitDevotional()" class="post-form">

              <div class="field">
                <label>Topic <span class="req">*</span></label>
                <input type="text" [(ngModel)]="dev.topic" name="topic"
                       placeholder="Feast on Church Calendar..." required maxlength="500">
              </div>

              <!-- Hidden field for devotion_type -->
              <input type="hidden" [(ngModel)]="dev.devotionType" name="devotionType">

              <!-- ===== Type of Devotional Radio Buttons ===== -->
              <div class="field">
                <label>Language of Mass Reading <span class="req">*</span></label>
                <div class="radio-group">
                  <label class="radio-label">
                    <input type="radio" name="devTypeRadio" value="public"
                           [(ngModel)]="dev.typeRadio" (change)="onDevTypeChange()">
                    <span>Choose Language</span>
                  </label>
                 <!-- <label class="radio-label">
                    <input type="radio" name="devTypeRadio" value="personal"
                           [(ngModel)]="dev.typeRadio" (change)="onDevTypeChange()">
                    <span>Personal Devotion</span>
                  </label> -->
                </div>
              </div>

              <!-- ===== PERSONAL DEVOTION IMAGE PICKER (shown only for 'personal') ===== -->
              @if (dev.typeRadio === 'public') {
                <div class="devotion-image-section">
                  <label class="section-label">Choose devotion picture (optional)</label>

                  <!-- Option 1: Re-use existing devotion picture -->
                  <div class="image-option">
                    <label class="checkbox-label">
                      <input type="checkbox" [(ngModel)]="personalImg.reuseExisting"
                             name="reuseExisting" (change)="onReuseExistingToggle()">
                      <span>Re-use existing devotion picture</span>
                    </label>

                    @if (personalImg.reuseExisting) {
                      @if (personalImg.loadingExisting) {
                        <div class="loading-text">Loading images...</div>
                      } @else if (personalImg.existingImages.length === 0) {
                        <div class="no-images-msg">No existing Christian pictures</div>
                      } @else {
                        <div class="existing-images-grid">
                          @for (img of personalImg.existingImages; track img) {
                            <div class="existing-img-thumb"
                                 [class.selected]="personalImg.selectedFilename === img"
                                 (click)="selectExistingImage(img)">
                              <img [src]="'/api/uploads/images/' + img" alt="Devotion image"
                                   (error)="onExistingImgError($index)">
                              @if (personalImg.selectedFilename === img) {
                                <div class="selected-overlay">
                                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none"
                                       stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
                                    <polyline points="20 6 9 17 4 12"/>
                                  </svg>
                                </div>
                              }
                            </div>
                          }
                        </div>
                      }
                    }
                  </div>

                  <!-- Option 2: Re-use profile picture (only if user has a real profile pic) -->
                  @if (personalImg.hasProfilePic) {
                    <div class="image-option">
                      <label class="checkbox-label">
                        <input type="checkbox" [(ngModel)]="personalImg.reuseProfilePic"
                               name="reuseProfilePic" (change)="onReuseProfilePicToggle()">
                        <span>Re-use profile picture as devotion image</span>
                      </label>

                      @if (personalImg.reuseProfilePic && personalImg.profilePicFilename) {
                        <div class="profile-pic-preview">
                          <img [src]="profilePicUrl(personalImg.profilePicFilename)"
                               alt="Profile picture" class="profile-pic-thumb">
                          <span class="preview-label">Your profile picture will be used</span>
                        </div>
                      }
                    </div>
                  }

                  <!-- Option 3: Upload new picture (hidden/disabled if reusing) -->
                  @if (!personalImg.reuseExisting && !personalImg.reuseProfilePic) {
                    <div class="image-option">
                      <label class="upload-label">Upload a new picture</label>
                      <input type="file" accept="image/*" (change)="onDevotionImage($event)">
                    </div>
                  } @else {
                    <div class="image-option reuse-active-hint">
                      <small class="hint">Uncheck the options above to upload a new picture instead.</small>
                    </div>
                  }
                </div>
              }

              <!-- ===== Church Devotional Dropdown (shown only for 'public') ===== -->
              @if (dev.typeRadio === 'public') {
                <div class="field">
                  <label>Select Church Language <span class="req">*</span></label>
                  <select [(ngModel)]="dev.selectedChurchId" name="selectedChurchId"
                          (change)="onChurchDevotionChange()" class="church-select">
                    <option value="">-- Choose a Mass Reading --</option>
                    @for (cd of churchDevotionals; track cd.id) {
                      <option [value]="cd.id">{{ cd.devotionName }} By {{ cd.churchName }}</option>
                    }
                    <option value="others">Others</option>
                  </select>
                </div>

                <!-- Author preview (shown when a church devotion with an existing author is selected) -->
                @if (dev.authorPreview) {
                  <div class="author-preview">
                    @if (dev.authorPreview.authorImage) {
                      <img [src]="'/api/uploads/images/' + dev.authorPreview.authorImage"
                           alt="Author" class="author-preview-img"
                           (error)="dev.authorPreview.authorImage = ''">
                    }
                    <div class="author-preview-info">
                      <span class="author-preview-name">{{ dev.authorPreview.authorFullname }}</span>
                      <small class="text-muted">Author</small>
                    </div>
                  </div>
                }

                <!-- "Others" fields (shown only when 'others' is selected) -->
                @if (dev.selectedChurchId === 'others') {
                  <small class="char-ct text-center">Please verify that this particular devotional is not already listed in the drop-down field above. We make regular updates</small>
                  <br><div class="field">
                    <label>Language of Mass Reading <span class="req">*</span></label>
                    <input type="text" [(ngModel)]="dev.otherDevotionName" name="otherDevotionName"
                           placeholder="Enter the language of mass reading..." maxlength="255" required>
                  </div>
                  <div class="field">
                    <label>Author <span class="req">*</span></label>
                    <input type="text" [(ngModel)]="dev.author" name="author"
                           placeholder="The Catholic Church" value="The Catnolic Church" maxlength="255" required>
                  </div>
                   <div class="field">
                    <label>Country of Church <span class="req">*</span></label>
                    <input type="text" [(ngModel)]="dev.churchName" name="churchName"
                           placeholder="Enter country of church " maxlength="255" required>
                  </div>
                  <div class="field">
                    <label>Holy Picture (optional)</label>
                    <input type="file" accept="image/*" (change)="onDevotionImage($event)">
                  </div>
                }
              }

              <div class="field">
                <label>Date of Readings <span class="req">*</span></label>
                <input type="date" [(ngModel)]="dev.devotionDate" name="devotionDate" required>
              </div>

               <div class="field">
                <label>Bible Verse <span class="req">*</span></label>
                <div class="scripture-picker">
                  <select [(ngModel)]="sc.testamentId" name="testamentId" (change)="loadBooks()" required>
                    <option [ngValue]="0">-- Testament --</option>
                    <option [ngValue]="1">Old Testament</option>
                    <option [ngValue]="2">New Testament</option>
                  </select>
                  <select [(ngModel)]="sc.bookId" name="bookId" (change)="loadChapters()"
                          [disabled]="!sc.books.length" required>
                    <option [ngValue]="0">-- Book --</option>
                    @for (b of sc.books; track b.id) {
                      <option [ngValue]="b.id">{{ b.bookName }}</option>
                    }
                  </select>
                  <select [(ngModel)]="sc.chapter" name="chapter" (change)="loadVerses()"
                          [disabled]="!sc.chapters.length" required>
                    <option [ngValue]="0">-- Chapter --</option>
                    @for (ch of sc.chapters; track ch) {
                      <option [ngValue]="ch">{{ ch }}</option>
                    }
                  </select>
                  <select [(ngModel)]="sc.verseId" name="verseId" [disabled]="!sc.verses.length" required>
                    <option [ngValue]="0">-- Verse --</option>
                    @for (v of sc.verses; track v.id) {
                      <option [ngValue]="v.id">{{ v.verse }}: {{ (v.text || '').slice(0, 80) }}{{ (v.text || '').length > 80 ? '...' : '' }}</option>
                    }
                  </select>
                </div>
              </div>
             
              <div class="field">
                <label>Details <span class="req">*</span></label>
                <textarea [(ngModel)]="dev.details" name="details" rows="8" required maxlength="20000"
                          placeholder="Write mass reading with biblical references..."></textarea>
                <small class="char-ct">{{ dev.details.length }}/20000</small>
              </div>

              <button type="submit" class="submit-btn" [disabled]="submitting">
                @if (submitting) { <span class="spinner"></span> Posting... }
                @else { Submit Mass Reading }
              </button>
            </form>
          }

          <!-- ==================== VIDEO FORM ==================== -->
          @if (selectedType === 'video') {
            <form (ngSubmit)="submitVideo()" class="post-form">

              <div class="field">
                <label>Title <span class="req">*</span></label>
                <input type="text" [(ngModel)]="vid.title" name="title"
                       placeholder="Title of video..." required maxlength="255">
              </div>

              <div class="field">
                <label>Speaker / Creator <span class="req">*</span></label>
                <input type="text" [(ngModel)]="vid.speaker" name="speaker"
                       placeholder="Name of speaker or creator" required maxlength="255">
              </div>

              <div class="field">
                <label>Description <span class="req">*</span></label>
                <textarea [(ngModel)]="vid.description" name="description" rows="5"
                          required maxlength="20000"
                          placeholder="Describe the content or subject of the video..."></textarea>
                <small class="char-ct">{{ vid.description.length }}/20000</small>
              </div>

              <div class="field">
                <label>Bible Verse <span class="req">*</span></label>
                <div class="scripture-picker">
                  <select [(ngModel)]="sc.testamentId" name="testamentId" (change)="loadBooks()" required>
                    <option [ngValue]="0">-- Testament --</option>
                    <option [ngValue]="1">Old Testament</option>
                    <option [ngValue]="2">New Testament</option>
                  </select>
                  <select [(ngModel)]="sc.bookId" name="bookId" (change)="loadChapters()"
                          [disabled]="!sc.books.length" required>
                    <option [ngValue]="0">-- Book --</option>
                    @for (b of sc.books; track b.id) {
                      <option [ngValue]="b.id">{{ b.bookName }}</option>
                    }
                  </select>
                  <select [(ngModel)]="sc.chapter" name="chapter" (change)="loadVerses()"
                          [disabled]="!sc.chapters.length" required>
                    <option [ngValue]="0">-- Chapter --</option>
                    @for (ch of sc.chapters; track ch) {
                      <option [ngValue]="ch">{{ ch }}</option>
                    }
                  </select>
                  <select [(ngModel)]="sc.verseId" name="verseId" [disabled]="!sc.verses.length" required>
                    <option [ngValue]="0">-- Verse --</option>
                    @for (v of sc.verses; track v.id) {
                      <option [ngValue]="v.id">{{ v.verse }}: {{ (v.text || '').slice(0, 80) }}{{ (v.text || '').length > 80 ? '...' : '' }}</option>
                    }
                  </select>
                </div>
                  </div>


              <div class="field">
                <label>Video File <span class="req">*</span></label>
                <input type="file" (change)="onVideoFile($event)"
                       accept="video/mp4,video/webm,video/ogg,video/quicktime,video/x-msvideo,video/x-matroska,video/3gpp">
               <!-- <small class="hint">MP4, WebM, OGG, MOV, AVI, MKV, 3GP &middot; Max {{ customLimits.maxSizeMB }}MB, {{ customLimits.maxDuration  }} min</small> -->
                <small class="hint">MP4, WebM, OGG, MOV, AVI, MKV, 3GP &middot; Max {{ customLimits.maxSizeMB }}MB, {{ customLimits.enabled ? customLimits.maxDuration : 10 }} min</small>
                <br><small class="hint" style="color: blue">If your video exceeds the limits, consider using a free online compressor or trimming tool to reduce its size or duration.
                  <br> Please if your file is larger than 200 MB, you may consider compressing it before upload to reduce the time you spend while waiting for our system to compress it during upload
                </small>
                <br><small class="hint" style="color: blue">But if you'd like to share a longer or larger video, please reach out to us via the 
                  <a  routerLink="/contact" style="color: red"><i class="bi bi-telephone" ></i>Our Contact Information</a> so we can assist you.</small>
                @if (vid.fileInfo) {
                  <div class="file-info">
                    {{ vid.fileInfo.name }} &middot; {{ vid.fileInfo.size }}
                    @if (vid.fileInfo.duration) { &middot; {{ vid.fileInfo.duration }} }
                  </div>
                }
                @if (vid.fileError) {
                  <div class="msg msg-error" style="margin-top:6px;">{{ vid.fileError }}</div>
                }
              </div>
                @if (isAdmin) {
  <div class="field">
    <label class="checkbox-label">
      <input type="checkbox" [(ngModel)]="customLimits.enabled"
             name="customLimitsEnabled" (change)="onCustomLimitsToggle()">
      <span>Specify custom duration and filesize</span>
    </label>
    @if (customLimits.enabled) {
      <div class="custom-limits-panel">
        <div class="d-flex gap-2 mt-2">
          <div class="flex-fill">
            <label class="small fw-semibold">Max duration (minutes)</label>
            <input type="number" class="form-control form-control-sm"
                   [(ngModel)]="customLimits.maxDuration" name="customDuration"
                   min="1" max="1440" step="1"
                   (ngModelChange)="onCustomLimitsChange()">
          </div>
          <div class="flex-fill">
            <label class="small fw-semibold">Max filesize (MB)</label>
            <input type="number" class="form-control form-control-sm"
                   [(ngModel)]="customLimits.maxSizeMB" name="customSize"
                   min="1" max="5000" step="1">
          </div>
        </div>
        <small class="text-muted">Admin override: up to {{ customLimits.maxDuration }} min, {{ customLimits.maxSizeMB }}MB</small>
      </div>
    }
  </div>
}
              @if (vid.uploadPct > 0 && vid.uploadPct < 100) {
                <div class="progress-wrap">
                  <div class="progress-fill" [style.width.%]="vid.uploadPct"></div>
                  <span class="progress-label">{{ vid.uploadPct }}%</span>
                </div>
                @if (uploadPhaseMsg) {
                  <div class="upload-phase-msg">{{ uploadPhaseMsg }}</div>
                }
              }

              <button type="submit" class="submit-btn"
                      [disabled]="submitting || !vid.file || !!vid.fileError">
                @if (submitting) { <span class="spinner"></span> Uploading... }
                @else { Submit Video }
              </button>
            </form>
          }

          <!-- ==================== GENERAL POST FORM ==================== -->
          @if (selectedType === 'general') {
            <form (ngSubmit)="submitGeneral()" class="post-form">

              <div class="field">
                <label>Title (optional)</label>
                <input type="text" [(ngModel)]="gen.title" name="title"
                       placeholder="Give your post a title..." maxlength="500">
              </div>

              <div class="field">
                <label>Bible Verse <span class="req">*</span></label>
                <div class="scripture-picker">
                  <select [(ngModel)]="sc.testamentId" name="testamentId" (change)="loadBooks()" required>
                    <option [ngValue]="0">-- Testament --</option>
                    <option [ngValue]="1">Old Testament</option>
                    <option [ngValue]="2">New Testament</option>
                  </select>
                  <select [(ngModel)]="sc.bookId" name="bookId" (change)="loadChapters()"
                          [disabled]="!sc.books.length" required>
                    <option [ngValue]="0">-- Book --</option>
                    @for (b of sc.books; track b.id) {
                      <option [ngValue]="b.id">{{ b.bookName }}</option>
                    }
                  </select>
                  <select [(ngModel)]="sc.chapter" name="chapter" (change)="loadVerses()"
                          [disabled]="!sc.chapters.length" required>
                    <option [ngValue]="0">-- Chapter --</option>
                    @for (ch of sc.chapters; track ch) {
                      <option [ngValue]="ch">{{ ch }}</option>
                    }
                  </select>
                  <select [(ngModel)]="sc.verseId" name="verseId" [disabled]="!sc.verses.length" required>
                    <option [ngValue]="0">-- Verse --</option>
                    @for (v of sc.verses; track v.id) {
                      <option [ngValue]="v.id">{{ v.verse }}: {{ (v.text || '').slice(0, 80) }}{{ (v.text || '').length > 80 ? '...' : '' }}</option>
                    }
                  </select>
                </div>
                  </div>

              <div class="field">
                <label>Content <span class="req">*</span></label>
                <textarea [(ngModel)]="gen.details" name="details" rows="5"
                          required maxlength="20000"
                          placeholder="What's on your mind?"></textarea>
                <small class="char-ct">{{ gen.details.length }}/20000</small>
              </div>

              <div class="field">
                <label>Images (up to 9)</label>
                <div class="image-picker">
                  @for (preview of gen.previews; track $index) {
                    <div class="img-thumb">
                      <img [src]="preview" alt="preview">
                      <button type="button" class="remove-img" (click)="removeImage($index)">&times;</button>
                    </div>
                  }
                  @if (gen.images.length < 9) {
                    <label class="add-img-btn">
                      <svg width="24" height="24" viewBox="0 0 24 24" fill="none"
                           stroke="currentColor" stroke-width="2" stroke-linecap="round">
                        <line x1="12" y1="5" x2="12" y2="19"/>
                        <line x1="5" y1="12" x2="19" y2="12"/>
                      </svg>
                      <input type="file" accept="image/*" (change)="addImages($event)"
                             style="display:none" multiple>
                    </label>
                  }
                </div>
                <small class="hint">{{ gen.images.length }}/9 images &middot; Max 20MB each</small>
              </div>

              <button type="submit" class="submit-btn" [disabled]="submitting">
                @if (submitting) { <span class="spinner"></span> Posting... }
                @else { Submit Post }
              </button>
            </form>
          }
        </div>
      }
    }
  `,
  styles: [`
    .create-bar {
      display: flex; gap: 10px; align-items: center; padding: 12px 16px;
      background: #fff; border-radius: 10px; margin-bottom: 16px;
      box-shadow: 0 2px 8px rgba(0,0,0,0.06); border: 1px solid #e8e8e8;
    }
    .custom-limits-panel {
  background: #fff8ed; border: 1px solid #f5a623; border-radius: 8px;
  padding: 12px; margin-top: 8px;
}
    .type-select {
      flex: 1; padding: 10px 12px; border: 1.5px solid #d0d0d0; border-radius: 8px;
      font-size: 0.9rem; background: #f9f9f9; outline: none; transition: border-color 0.2s;
    }
    .type-select:focus { border-color: #1B3A5C; }
    .create-btn {
      display: flex; align-items: center; gap: 6px; padding: 10px 18px;
      background: #1B3A5C; color: #fff; border: none; border-radius: 8px;
      font-weight: 600; font-size: 0.88rem; cursor: pointer; transition: all 0.2s; white-space: nowrap;
    }
    .create-btn:hover:not(:disabled) { background: #14304D; transform: translateY(-1px); }
    .create-btn:disabled { opacity: 0.5; cursor: not-allowed; }

    .form-panel {
      background: #fff; border-radius: 10px; padding: 20px; margin-bottom: 16px;
      box-shadow: 0 2px 12px rgba(0,0,0,0.08); border: 1px solid #e0e0e0;
      animation: slideDown 0.3s ease;
    }
    @keyframes slideDown { from { opacity:0; transform:translateY(-10px); } to { opacity:1; transform:translateY(0); } }

    .form-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; }
    .form-header h4 { margin: 0; color: #1B3A5C; font-size: 1.1rem; }
    .close-btn { background:none; border:none; font-size:1.5rem; cursor:pointer; color:#999; padding:0 4px; }
    .close-btn:hover { color:#333; }

    .field { margin-bottom: 14px; }
    .field label { display: block; font-size: 0.85rem; font-weight: 600; margin-bottom: 5px; color: #333; }
    .req { color: #c62828; }
    .field input[type="text"], .field input[type="date"], .field textarea, .field select {
      width: 100%; padding: 10px 12px; border: 1.5px solid #d0d0d0; border-radius: 8px;
      font-size: 0.9rem; font-family: inherit; outline: none; transition: border-color 0.2s;
      box-sizing: border-box; background: #fafafa;
    }
    .field input:focus, .field textarea:focus, .field select:focus { border-color: #1B3A5C; background: #fff; }
    .char-ct { font-size: 0.78rem; color: #999; float: right; }
    .hint { font-size: 0.8rem; color: #999; }
      .upload-phase-msg {
      font-size: 0.8rem;
      color: #666;
      text-align: center;
      margin-top: 4px;
      font-style: italic;
    }

    /* Radio buttons */
    .radio-group { display: flex; gap: 20px; margin-top: 4px; }
    .radio-label {
      display: flex; align-items: center; gap: 6px; cursor: pointer;
      font-size: 0.88rem; color: #444;
    }
    .radio-label input[type="radio"] {
      width: auto; accent-color: #1B3A5C; margin: 0; cursor: pointer;
    }
    @media (max-width: 480px) { .radio-group { flex-direction: column; gap: 10px; } }

    /* ===== Personal Devotion Image Section ===== */
    .devotion-image-section {
      background: #f8f9fb; border: 1px solid #e2e6ec; border-radius: 10px;
      padding: 16px; margin-bottom: 14px; animation: slideDown 0.25s ease;
    }
    .section-label {
      display: block; font-size: 0.9rem; font-weight: 600; color: #1B3A5C;
      margin-bottom: 12px;
    }
    .image-option { margin-bottom: 12px; }
    .image-option:last-child { margin-bottom: 0; }

    .checkbox-label {
      display: flex; align-items: center; gap: 8px; cursor: pointer;
      font-size: 0.88rem; color: #444;
    }
    .checkbox-label input[type="checkbox"] {
      width: auto; accent-color: #1B3A5C; margin: 0; cursor: pointer;
    }

    .loading-text {
      font-size: 0.82rem; color: #888; padding: 8px 0 4px 26px; font-style: italic;
    }
    .no-images-msg {
      font-size: 0.82rem; color: #999; padding: 8px 0 4px 26px;
    }

    .existing-images-grid {
      display: flex; flex-wrap: wrap; gap: 8px; margin-top: 8px; padding-left: 26px;
    }
    .existing-img-thumb {
      position: relative; width: 64px; height: 64px; border-radius: 8px;
      overflow: hidden; border: 2px solid #d0d0d0; cursor: pointer;
      transition: border-color 0.2s, transform 0.15s;
    }
    .existing-img-thumb:hover { border-color: #1B3A5C; transform: scale(1.05); }
    .existing-img-thumb.selected { border-color: #1B3A5C; border-width: 3px; }
    .existing-img-thumb img { width: 100%; height: 100%; object-fit: cover; }
    .selected-overlay {
      position: absolute; inset: 0; background: rgba(27, 58, 92, 0.45);
      display: flex; align-items: center; justify-content: center;
    }

    .profile-pic-preview {
      display: flex; align-items: center; gap: 10px; margin-top: 8px; padding-left: 26px;
    }
    .profile-pic-thumb {
      width: 48px; height: 48px; border-radius: 50%; object-fit: cover;
      border: 2px solid #1B3A5C;
    }
    .preview-label { font-size: 0.82rem; color: #666; }

    .upload-label {
      display: block; font-size: 0.85rem; font-weight: 600; color: #555;
      margin-bottom: 6px;
    }
    .reuse-active-hint { padding-left: 26px; }

    /* Author preview card */
    .author-preview {
      display: flex; align-items: center; gap: 12px; padding: 10px 14px;
      background: #f0f7ff; border-radius: 8px; margin-bottom: 14px;
      border: 1px solid #d0e3f7;
    }
    .author-preview-img {
      width: 48px; height: 48px; border-radius: 50%; object-fit: cover;
      border: 2px solid #fff; box-shadow: 0 1px 4px rgba(0,0,0,0.1);
    }
    .author-preview-info { display: flex; flex-direction: column; }
    .author-preview-name { font-weight: 600; font-size: 0.9rem; color: #1B3A5C; }

    .scripture-picker { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
    .scripture-picker select { font-size: 0.84rem; }
    @media (max-width: 480px) { .scripture-picker { grid-template-columns: 1fr; } }

    .file-info {
      margin-top: 6px; padding: 8px 12px; background: #f0f7ff; border-radius: 6px;
      font-size: 0.82rem; color: #1B3A5C;
    }

    .progress-wrap {
      position: relative; height: 24px; background: #e0e0e0; border-radius: 12px;
      margin-bottom: 12px; overflow: hidden;
    }
    .progress-fill { height: 100%; background: linear-gradient(90deg,#1B3A5C,#2E75B6); border-radius: 12px; transition: width 0.3s; }
    .progress-label { position: absolute; top: 50%; left: 50%; transform: translate(-50%,-50%); font-size: 0.78rem; font-weight: 600; color: #fff; }

    .image-picker { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 6px; }
    .img-thumb { position: relative; width: 80px; height: 80px; border-radius: 8px; overflow: hidden; border: 1px solid #ddd; }
    .img-thumb img { width: 100%; height: 100%; object-fit: cover; }
    .remove-img {
      position: absolute; top: 2px; right: 2px; background: rgba(0,0,0,0.6);
      color: #fff; border: none; border-radius: 50%; width: 20px; height: 20px;
      font-size: 12px; cursor: pointer; line-height: 1; display: flex; align-items: center; justify-content: center;
    }
    .add-img-btn {
      width: 80px; height: 80px; border: 2px dashed #ccc; border-radius: 8px;
      display: flex; align-items: center; justify-content: center; cursor: pointer;
      color: #999; transition: border-color 0.2s;
    }
    .add-img-btn:hover { border-color: #1B3A5C; color: #1B3A5C; }

    .submit-btn {
      display: flex; align-items: center; justify-content: center; gap: 6px;
      width: 100%; padding: 12px; background: #1B3A5C; color: #fff; border: none;
      border-radius: 8px; font-size: 0.92rem; font-weight: 600; cursor: pointer; transition: all 0.2s;
    }
    .submit-btn:hover:not(:disabled) { background: #14304D; }
    .submit-btn:disabled { opacity: 0.6; cursor: not-allowed; }

    .spinner { width:16px; height:16px; border:2px solid rgba(255,255,255,0.3); border-top-color:#fff; border-radius:50%; animation:spin .7s linear infinite; }
    @keyframes spin { to { transform:rotate(360deg); } }

    .msg { padding: 10px 14px; border-radius: 8px; font-size: 0.85rem; margin-bottom: 12px; }
    .msg-success { background: #e8f5e9; color: #2e7d32; border: 1px solid #c8e6c9; }
    .msg-error { background: #fdecea; color: #c62828; border: 1px solid #f5c6cb; }

    @media (max-width: 480px) {
      .create-bar { flex-direction: column; }
      .create-btn { width: 100%; justify-content: center; }
    }
  `]
})
export class CreatePostComponent {
  @Output() postCreated = new EventEmitter<void>();

  selectedType = '';
  showForm = false;
  submitting = false;
  successMsg = '';
  errorMsg = '';

  // Devotional form
  dev = {
    topic: '', author: '', devotionDate: '', details: '',
    image: null as File | null,
    devotionType: '',           // 'personal' or the devotion_name
    typeRadio: '',              // 'personal' or 'public'
    selectedChurchId: '',       // id of selected church devotional, or 'others'
    otherDevotionName: '',      // manual devotion name when 'others'
    authorPreview: null as { authorFullname: string; authorImage: string } | null,
    existingImageFilename: '',   // reuse existing author image (skip upload)
    churchName: ''              // for "Others" public devotionals
  };

  // Personal devotion image picker state
  personalImg = {
    reuseExisting: false,
    loadingExisting: false,
    existingImages: [] as string[],       // list of unique filenames from past devotionals
    selectedFilename: '',                 // which existing image the user picked
    hasProfilePic: false,
    profilePicFilename: '',
    reuseProfilePic: false
  };

  // Church devotionals loaded from API
  churchDevotionals: any[] = [];

  // Video form
  vid = {
    title: '', speaker: '', description: '',
    file: null as File | null,
    fileInfo: null as { name: string; size: string; duration?: string } | null,
    fileError: '', uploadPct: 0
  };
 uploadPhaseMsg = '';
  // General post form
  gen = { title: '', details: '', images: [] as File[], previews: [] as string[] };

  // Admin custom limits for video
isAdmin = false;
isModerator = false;
customLimits = {
  enabled: false,
  maxDuration: 10,   //  (default 10 min)
  maxSizeMB: 2000      // MB (default 500)
};
  // Scripture cascading dropdowns
  sc = {
    testamentId: 0, bookId: 0, chapter: 0, verseId: 0,
    books: [] as any[], chapters: [] as number[], verses: [] as any[]
  };

private chunkedUpload = inject(ChunkedUploadService);

constructor(
  public auth: AuthService,
  private postSvc: PostService
) {
  const user = this.auth.currentUser();
  this.isAdmin = user?.userType === 'admin' ;
  this.isModerator = user?.userType === 'moderator';
}


  onTypeChange(): void { this.showForm = false; this.clearMsg(); }
  toggleForm(): void { this.showForm = !this.showForm; this.clearMsg(); }
  private clearMsg(): void { this.successMsg = ''; this.errorMsg = ''; }

  // ==================== Devotional Type Logic ====================

  /**
   * Called when the radio button changes between 'personal' and 'public'.
   */
  onDevTypeChange(): void {
    this.dev.authorPreview = null;
    this.dev.existingImageFilename = '';
    this.dev.selectedChurchId = '';
    this.dev.otherDevotionName = '';
    this.dev.image = null;
    this.dev.churchName = '';

    // Reset personal image picker state
    this.resetPersonalImgState();

    if (this.dev.typeRadio === 'personal') {
      // Personal devotion: set devotion_type and author from logged-in user
      this.dev.devotionType = 'personal';
      this.dev.author = this.auth.currentUser()?.fullName || '';

      // Check if the user has a real profile picture
      this.checkProfilePicture();
    } else if (this.dev.typeRadio === 'public') {
      // Public church devotional: load the church devotionals list
      this.dev.devotionType = '';
      this.dev.author = '';
      this.loadChurchDevotionals();
    }
  }

  /**
   * Reset the personal image picker to defaults.
   */
  private resetPersonalImgState(): void {
    this.personalImg = {
      reuseExisting: false,
      loadingExisting: false,
      existingImages: [],
      selectedFilename: '',
      hasProfilePic: false,
      profilePicFilename: '',
      reuseProfilePic: false
    };
  }

  /**
   * Check if the current user has a real profile picture (not dummy.jpg or default-no-image).
   */
  private checkProfilePicture(): void {
    const user = this.auth.currentUser();
    if (!user) return;

    const pic = user.profileImage || '';
    const isDefault = !pic || pic === 'dummy.jpg' || pic.includes('default-no-image');

    this.personalImg.hasProfilePic = !isDefault;
    this.personalImg.profilePicFilename = isDefault ? '' : pic;
  }

   profilePicUrl( avatar: string): string {
   /* if(this.post.oauthImage != null && this.post.oauthImage !== undefined && this.post.oauthImage !== '') {
      return this.post.oauthImage;
    }*/
    
    if (avatar.startsWith('/') || avatar.startsWith('http') || avatar.startsWith('data:')) return avatar;
    return `/api/uploads/profiles/${avatar}`;
  }
  /**
   * Called when "Re-use existing devotion picture" checkbox is toggled.
   */
  onReuseExistingToggle(): void {
    // If turning on, uncheck the profile pic option
    if (this.personalImg.reuseExisting) {
      this.personalImg.reuseProfilePic = false;
      this.dev.image = null; // clear any uploaded file
      this.dev.existingImageFilename = '';
      this.personalImg.selectedFilename = '';

      // Load existing images if not already loaded
      if (this.personalImg.existingImages.length === 0) {
        this.personalImg.loadingExisting = true;
        this.postSvc.getMyDevotionImages().subscribe({
          next: res => {
            this.personalImg.loadingExisting = false;
            if (res.success) {
              this.personalImg.existingImages = res.data || [];
            }
          },
          error: () => {
            this.personalImg.loadingExisting = false;
            this.personalImg.existingImages = [];
          }
        });
      }
    } else {
      // Unchecked — clear selection
      this.personalImg.selectedFilename = '';
      this.dev.existingImageFilename = '';
    }
  }

  /**
   * Called when "Re-use profile picture" checkbox is toggled.
   */
  onReuseProfilePicToggle(): void {
    if (this.personalImg.reuseProfilePic) {
      // If turning on, uncheck existing images option
      this.personalImg.reuseExisting = false;
      this.personalImg.selectedFilename = '';
      this.dev.image = null; // clear any uploaded file
      this.dev.existingImageFilename = this.personalImg.profilePicFilename;
    } else {
      this.dev.existingImageFilename = '';
    }
  }

  /**
   * Called when user clicks one of the existing devotion images to select it.
   */
  selectExistingImage(filename: string): void {
    if (this.personalImg.selectedFilename === filename) {
      // Toggle off if clicking the same one
      this.personalImg.selectedFilename = '';
      this.dev.existingImageFilename = '';
    } else {
      this.personalImg.selectedFilename = filename;
      this.dev.existingImageFilename = filename;
    }
  }

  /**
   * Handle error loading an existing image thumbnail (remove it from the list).
   */
  onExistingImgError(index: number): void {
    this.personalImg.existingImages.splice(index, 1);
  }

  /**
   * Load all church devotionals for the dropdown.
   */
  loadChurchDevotionals(): void {
    if (this.churchDevotionals.length > 0) return; // already loaded
    this.postSvc.getChurchDevotionals().subscribe({
      next: res => {
        if (res.success) this.churchDevotionals = res.data;
      }
    });
  }

  /**
   * Called when the church devotional dropdown changes.
   */
  onChurchDevotionChange(): void {
    this.dev.authorPreview = null;
    this.dev.existingImageFilename = '';
    this.dev.author = '';
    this.dev.image = null;

    if (!this.dev.selectedChurchId || this.dev.selectedChurchId === 'others') {
      this.dev.devotionType = '';
      return;
    }

    const selected = this.churchDevotionals.find(
      cd => String(cd.id) === String(this.dev.selectedChurchId)
    );

    if (selected) {
      this.dev.devotionType = selected.devotionName;

      if (selected.currentAuthorId) {
        this.postSvc.getDevotionAuthor(selected.currentAuthorId).subscribe({
          next: res => {
            if (res.success && res.data) {
              const author = res.data;
              this.dev.author = author.authorFullname;
              this.dev.authorPreview = {
                authorFullname: author.authorFullname,
                authorImage: author.authorImage || ''
              };
              if (author.authorImage) {
                this.dev.existingImageFilename = author.authorImage;
              }
            }
          }
        });
      }
    }
  }

  // ==================== Scripture Cascade ====================

  loadBooks(): void {
    this.sc.books = []; this.sc.chapters = []; this.sc.verses = [];
    this.sc.bookId = 0; this.sc.chapter = 0; this.sc.verseId = 0;
    if (!this.sc.testamentId) return;
    this.postSvc.getBooks(this.sc.testamentId).subscribe({
      next: res => { if (res.success) this.sc.books = res.data; }
    });
  }

  loadChapters(): void {
    this.sc.chapters = []; this.sc.verses = [];
    this.sc.chapter = 0; this.sc.verseId = 0;
    if (!this.sc.bookId) return;
    this.postSvc.getChapters(this.sc.bookId).subscribe({
      next: res => { if (res.success) this.sc.chapters = res.data; }
    });
  }

  loadVerses(): void {
    this.sc.verses = []; this.sc.verseId = 0;
    if (!this.sc.bookId || !this.sc.chapter) return;
    this.postSvc.getVerses(this.sc.bookId, this.sc.chapter).subscribe({
      next: res => { if (res.success) this.sc.verses = res.data; }
    });
  }

  // ==================== Devotional Submit ====================

  onDevotionImage(event: Event): void {
    this.dev.image = (event.target as HTMLInputElement).files?.[0] || null;
  }

  submitDevotional(): void {
    // Validate required fields
    if (!this.dev.topic || !this.dev.details || !this.dev.devotionDate) {
      this.errorMsg = 'Please fill in topic, details, and date.'; return;
    }
    if (!this.dev.typeRadio) {
      this.errorMsg = 'Please select the type of devotional.'; return;
    }
    if (this.dev.typeRadio === 'public') {
      if (!this.dev.selectedChurchId) {
        this.errorMsg = 'Please select a church devotional.'; return;
      }
      if (this.dev.selectedChurchId === 'others') {
        if (!this.dev.otherDevotionName) {
          this.errorMsg = 'Please enter the name of the devotional.'; return;
        }
        if (!this.dev.author) {
          this.errorMsg = 'Please enter the author name.'; return;
        }
        this.dev.devotionType = this.dev.otherDevotionName;
      }
    }

    this.clearMsg(); this.submitting = true;

    const data: any = {
      topic: this.dev.topic,
      details: this.dev.details,
      author: this.dev.author,
      devotionDate: this.dev.devotionDate,
      devotionType: this.dev.devotionType,
      churchName: this.dev.churchName
    };
    if (this.sc.verseId) data.scriptureRef = String(this.sc.verseId);

    // If we have an existing image filename (from any source), send it
    if (this.dev.existingImageFilename) {
      data.existingImageFilename = this.dev.existingImageFilename;
    }

    // Only upload a new image file if no existing image is being reused
    const imageFile = this.dev.existingImageFilename ? undefined : (this.dev.image || undefined);

    this.postSvc.createDevotional(data, imageFile).subscribe({
      next: () => {
        this.submitting = false;
        this.successMsg = 'Devotional posted successfully!';
        this.resetDevotionalForm();
        this.postCreated.emit();
      },
      error: err => { this.submitting = false; this.errorMsg = err.error?.message || 'Failed to create devotional.'; }
    });
  }

  private resetDevotionalForm(): void {
    this.dev = {
      topic: '', author: '', devotionDate: '', details: '',
      image: null, devotionType: '', typeRadio: '',
      selectedChurchId: '', otherDevotionName: '',
      authorPreview: null, existingImageFilename: '', churchName: ''
    };
    this.resetPersonalImgState();
    this.sc = { testamentId: 0, bookId: 0, chapter: 0, verseId: 0, books: [], chapters: [], verses: [] };
  }

  // ==================== Video ====================

  onVideoFile(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    this.vid.fileError = ''; this.vid.fileInfo = null; this.vid.file = null;
    if (!file) return;

    const ext = file.name.split('.').pop()?.toLowerCase() || '';
    const allowed = ['mp4','webm','ogg','m4v','mov','avi','mkv','3gp'];
    if (!allowed.includes(ext)) {
      this.vid.fileError = 'Invalid format. Allowed: ' + allowed.join(', ');
      (event.target as HTMLInputElement).value = ''; return;
    }

    const sizeMB = file.size / (1024 * 1024);
    const maxSize = this.customLimits.enabled ? this.customLimits.maxSizeMB : 2000;
    if (sizeMB > maxSize) {
      this.vid.fileError = `File too large (${sizeMB.toFixed(1)}MB). Max ${maxSize}MB. `;
      (event.target as HTMLInputElement).value = ''; return;
    }

    this.vid.file = file;
    this.vid.fileInfo = {
      name: file.name,
      size: sizeMB < 1 ? `${(file.size / 1024).toFixed(1)} KB` : `${sizeMB.toFixed(1)} MB`
    };

    const video = document.createElement('video');
    video.preload = 'metadata';
    video.onloadedmetadata = () => {
      const dur = video.duration;
      if (dur && isFinite(dur)) {
        const mins = Math.floor(dur / 60);
        const secs = Math.floor(dur % 60);
        this.vid.fileInfo!.duration = `${mins}:${secs.toString().padStart(2, '0')}`;
        const maxDur = this.customLimits.enabled ? this.customLimits.maxDuration * 60 : 600;
        const maxMins = Math.floor(maxDur / 60);
        if (dur > maxDur) {
        this.vid.fileError = `Video too long (${mins}:${secs.toString().padStart(2, '0')}). Max ${maxMins} minutes.`;
          this.vid.file = null;
        }
      }
      URL.revokeObjectURL(video.src);
    };
    video.src = URL.createObjectURL(file);
  }

 /* submitVideo(): void {
    if (!this.vid.title || !this.vid.speaker || !this.vid.file) {
      this.errorMsg = 'Please fill in all required fields and select a video.'; return;
    }
    this.clearMsg(); this.submitting = true; this.vid.uploadPct = 0;

    const localFile = this.vid.file;
    const data = { topic: this.vid.title, details: this.vid.description, author: this.vid.speaker };

    this.postSvc.createVideo(data, localFile, pct => { this.vid.uploadPct = pct; }).subscribe({
      next: (res) => {
        this.submitting = false; this.vid.uploadPct = 100;
        this.successMsg = 'Video uploaded successfully! Generating thumbnail...';
        this.vid = { title:'', speaker:'', description:'', file:null, fileInfo:null, fileError:'', uploadPct:0 };

      
          if (res.success) {
        this.successMsg = 'Video uploaded successfully!';
        this.postCreated.emit();
      }
      },
      error: err => {
        this.submitting = false; this.vid.uploadPct = 0;
        const msg = err?.error?.message
          || err?.message
          || (err?.status ? 'Server error: ' + err.status + ' ' + (err.statusText || '') : '')
          || 'Video upload failed. Please check your connection and try again.';
        this.errorMsg = msg;
      }
    });
  } */

     submitVideo(): void {
    if (!this.vid.title || !this.vid.speaker || !this.vid.file) {
      this.errorMsg = 'Please fill in all required fields and select a video.';
      return;
    }
    this.clearMsg();
    this.submitting = true;
    this.vid.uploadPct = 0;
    this.uploadPhaseMsg = '';

    const { progress$, result } = this.chunkedUpload.uploadVideo(this.vid.file, {
      topic: this.vid.title,
      speaker: this.vid.speaker,
      description: this.vid.description
    });

    // Subscribe to progress updates
    progress$.subscribe({
      next: (p: ChunkedUploadProgress) => {
        this.vid.uploadPct = p.percent;
        this.uploadPhaseMsg = p.message;

        if (p.phase === 'error') {
          this.submitting = false;
          this.vid.uploadPct = 0;
          this.errorMsg = p.message;
          this.uploadPhaseMsg = '';
        }
      }
    });

    // Handle final result
    result.then(res => {
      this.submitting = false;
      if (res.success) {
        this.vid.uploadPct = 100;
        this.successMsg = 'Video uploaded successfully!';
        this.vid = {
          title: '', speaker: '', description: '',
          file: null, fileInfo: null, fileError: '', uploadPct: 0
        };
        this.uploadPhaseMsg = '';
        this.postCreated.emit();
      } else {
        this.vid.uploadPct = 0;
        this.errorMsg = res.error || 'Video upload failed.';
        this.uploadPhaseMsg = '';
      }
    });
  }
onCustomLimitsToggle(): void {
  if (!this.customLimits.enabled) {
    this.customLimits.maxDuration = 10;
    this.customLimits.maxSizeMB = 2000;
  }
  // Re-validate current file if one is selected
  if (this.vid.file) {
    this.vid.fileError = '';
    this.revalidateVideoFile();
  }
}

onCustomLimitsChange(): void {
  // Clamp values to reasonable bounds
  if (this.customLimits.maxDuration < 1) this.customLimits.maxDuration = 1;
  if (this.customLimits.maxDuration > 1440) this.customLimits.maxDuration = 1440;
  if (this.customLimits.maxSizeMB < 1) this.customLimits.maxSizeMB = 1;
  if (this.customLimits.maxSizeMB > 5000) this.customLimits.maxSizeMB = 5000;
  // Re-validate current file against new limits
  if (this.vid.file) {
    this.vid.fileError = '';
    this.revalidateVideoFile();
  }
}

private revalidateVideoFile(): void {
  if (!this.vid.file) return;
  const maxSize = this.customLimits.enabled ? this.customLimits.maxSizeMB : 2000;
  const sizeMB = this.vid.file.size / (1024 * 1024);
  if (sizeMB > maxSize) {
    this.vid.fileError = `File too large (${sizeMB.toFixed(1)}MB). Max ${maxSize}MB.`;
    return;
  }
  // Duration re-check requires reading metadata again
  const video = document.createElement('video');
  video.preload = 'metadata';
  video.onloadedmetadata = () => {
    const dur = video.duration;
    if (dur && isFinite(dur)) {
      const maxDur = this.customLimits.enabled ? this.customLimits.maxDuration * 60 : 600;
      const mins = Math.floor(dur / 60);
      const secs = Math.floor(dur % 60);
      const maxMins = Math.floor(maxDur / 60);
      if (dur > maxDur) {
        this.vid.fileError = `Video too long (${mins}:${secs.toString().padStart(2, '0')}). Max ${maxMins} minutes.`;
      }
    }
    URL.revokeObjectURL(video.src);
  };
  video.src = URL.createObjectURL(this.vid.file);
}
  private generateThumbnailFromLocalFile(videoId: number, localFile: File): Promise<void> {
    return new Promise<void>((resolve) => {
      const video = document.createElement('video');
      video.preload = 'auto';
      video.muted = true;
      video.playsInline = true;
      video.style.position = 'fixed';
      video.style.top = '-9999px';
      video.style.width = '1px';
      video.style.height = '1px';
      document.body.appendChild(video);

      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        try { URL.revokeObjectURL(video.src); video.remove(); } catch {}
        resolve();
      };

      const timeout = setTimeout(() => { finish(); }, 30000);

      video.onloadedmetadata = () => {
        video.currentTime = Math.max(0.5, Math.min(5, video.duration * 0.25));
      };

      video.onseeked = () => {
        if (done) return;
        setTimeout(() => {
          if (done) return;
          try {
            let w = video.videoWidth, h = video.videoHeight;
            if (!w || !h) { clearTimeout(timeout); finish(); return; }
            if (w > 640) { h = Math.round(640 * (h / w)); w = 640; }
            const canvas = document.createElement('canvas');
            canvas.width = w; canvas.height = h;
            canvas.getContext('2d')!.drawImage(video, 0, 0, w, h);
            canvas.toBlob(blob => {
              clearTimeout(timeout);
              if (blob && blob.size > 500) {
                this.postSvc.uploadThumbnail(videoId, blob).subscribe({
                  next: () => finish(), error: () => finish()
                });
              } else { finish(); }
            }, 'image/jpeg', 0.75);
          } catch { clearTimeout(timeout); finish(); }
        }, 300);
      };

      video.onerror = () => { clearTimeout(timeout); finish(); };
      video.src = URL.createObjectURL(localFile);
    });
  }

  // ==================== General Post ====================

  addImages(event: Event): void {
    const files = (event.target as HTMLInputElement).files;
    if (!files) return;
    for (let i = 0; i < files.length && this.gen.images.length < 9; i++) {
      const file = files[i];
      if (!file.type.startsWith('image/')) continue;
      if (file.size > 20 * 1024 * 1024) { this.errorMsg = `"${file.name}" exceeds 20MB.`; continue; }
      this.gen.images.push(file);
      const reader = new FileReader();
      reader.onload = e => { this.gen.previews.push(e.target!.result as string); };
      reader.readAsDataURL(file);
    }
    (event.target as HTMLInputElement).value = '';
  }

  removeImage(idx: number): void {
    this.gen.images.splice(idx, 1);
    this.gen.previews.splice(idx, 1);
  }

  submitGeneral(): void {
    if (!this.gen.details) { this.errorMsg = 'Post content is required.'; return; }
    this.clearMsg(); this.submitting = true;

    const data = { title: this.gen.title || null, details: this.gen.details };

    this.postSvc.createGeneralPost(data, this.gen.images.length > 0 ? this.gen.images : undefined).subscribe({
      next: () => {
        this.submitting = false; this.successMsg = 'Post created successfully!';
        this.gen = { title: '', details: '', images: [], previews: [] };
        this.postCreated.emit();
      },
      error: err => { this.submitting = false; this.errorMsg = err.error?.message || 'Failed to create post.'; }
    });
  }
}
