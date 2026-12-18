#include <CoreGraphics/CoreGraphics.h>
#include <ImageIO/ImageIO.h>
#include <Foundation/Foundation.h>
#include <cmath>
#include <vector>
#include <cstdio>
#include <chrono>
#include <algorithm>
using namespace std;
using Pixel=unsigned char;
using Img=vector<unsigned char>;
extern "C" {
void* oidnNewDevice(int);
void oidnSetDeviceInt(void*,const char*,int);
void oidnCommitDevice(void*);
void* oidnNewFilter(void*,const char*);
void oidnSetSharedFilterImage(void*,const char*,void*,int,size_t,size_t,size_t,size_t,size_t);
void oidnSetFilterInt(void*,const char*,int);
void oidnSetFilterBool(void*,const char*,bool);
void oidnCommitFilter(void*);
void oidnExecuteFilter(void*);
int oidnGetDeviceError(void*,const char**);
}
void* device=nullptr;
void* filter=nullptr;
vector<float> srcF,dstF;
void check(){
const char* e;
if(oidnGetDeviceError(device,&e)){fprintf(stderr,"OIDN error: %s\n",e);exit(11);}
}
void denoise(Img& px,int w,int h,int quality){
  if(!device){
    srcF.resize(w*h*3);dstF.resize(w*h*3);
    device=oidnNewDevice(1); check();
    oidnSetDeviceInt(device,"numThreads",4);
    oidnCommitDevice(device); check();
    filter=oidnNewFilter(device,"RT"); check();
    oidnSetSharedFilterImage(filter,"color",srcF.data(),3,w,h,0,0,0);
    oidnSetSharedFilterImage(filter,"output",dstF.data(),3,w,h,0,0,0);
    oidnSetFilterBool(filter,"srgb",true);
    oidnSetFilterInt(filter,"quality",quality);
    oidnCommitFilter(filter); check();
  }
  assert(srcF.size()==w*h*3);
  for(int i=0;i<w*h;i++)for(int k=0;k<3;k++)srcF[i*3+k]=px[i*4+k]/255.f;
  oidnExecuteFilter(filter); check();
  for(int i=0;i<w*h;i++)for(int k=0;k<3;k++)px[i*4+k]=clamp(lroundf(dstF[i*3+k]*255),0l,255l);
}
void custom(Img& px,int w,int h);
void convert(NSString* in,NSString* out,int level){
  auto input=CGImageSourceCreateWithURL((__bridge CFURLRef)[NSURL fileURLWithPath:in],NULL);
  if(!input){fprintf(stderr,"Cannot open %s\n",in.UTF8String);exit(8);}
  auto img=CGImageSourceCreateImageAtIndex(input,0,NULL);
  int w=CGImageGetWidth(img),h=CGImageGetHeight(img);
  Img px(w*h*4);
  auto colors=CGColorSpaceCreateWithName(kCGColorSpaceSRGB);
  auto ctx=CGBitmapContextCreate(px.data(),w,h,8,w*4,colors,kCGImageAlphaNoneSkipLast|kCGBitmapByteOrder32Big);
  CGContextDrawImage(ctx,CGRectMake(0,0,w,h),img);
  CGImageRelease(img);CFRelease(input);
  if(level<0){Img guide=px;custom(guide,w,h);denoise(px,w,h,-level);for(int i=0;i<w*h*4;i++){float d=guide[i]-float(px[i]);px[i]=clamp(lroundf(px[i]+clamp(d*.53f,-16.f,16.f)),0l,255l);}}else if(level)denoise(px,w,h,level);else custom(px,w,h);
  auto dst=CGBitmapContextCreateImage(ctx);
  auto dest=CGImageDestinationCreateWithURL((__bridge CFURLRef)[NSURL fileURLWithPath:out],CFSTR("public.jpeg"),1,NULL);
  NSDictionary* opts=@{(__bridge NSString*)kCGImageDestinationLossyCompressionQuality:@.99};
  CGImageDestinationAddImage(dest,dst,(__bridge CFDictionaryRef)opts);
  if(!CGImageDestinationFinalize(dest))exit(2);
  CGImageRelease(dst);CGContextRelease(ctx);CFRelease(dest);CGColorSpaceRelease(colors);
}
int main(int argc,char** argv){
 if(argc<4)return 1;
 for(int j=3;j<argc;j++) @autoreleasepool{
   NSString* in=[NSString stringWithUTF8String:argv[j]];
   NSString* dir=[NSString stringWithUTF8String:argv[2]];
   NSString* out=[dir stringByAppendingPathComponent:[[in.lastPathComponent stringByDeletingPathExtension] stringByAppendingPathExtension:@"jpg"]];
   if([in.stringByStandardizingPath isEqualToString:out.stringByStandardizingPath]) return 1;
   auto t=chrono::steady_clock::now();
   convert(in,out,atoi(argv[1]));
   fprintf(stderr,"%s %.1fms\n",out.UTF8String,chrono::duration<double,milli>(chrono::steady_clock::now()-t).count()); 
 }
 return 0;
}
#include "custom.h"
