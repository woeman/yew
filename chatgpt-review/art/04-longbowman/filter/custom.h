// Soft-trimmed bilateral. The guide downweights hot pixels before range weights are evaluated.
void custom(Img& px,int w,int h){
    const int n=w*h;
    auto luma=[&](int i) -> int{return (px[4*i]*5+px[4*i+1]*9+px[4*i+2]*2)>>4;};
    vector<float> guide(n);
    vector<int> lum(n);
    for(int i=0;i<n;++i)lum[i]=luma(i);
    const int dir[9]={-w-1,-w,-w+1,-1,0,1,w-1,w,w+1};
    for(int i=w+1;i<n-w-1;i++){
        int low=255,high=0,sum=0;
        bool same=true;
        for(int d:dir){const int v=lum[i+d];low=min(v,low);high=max(v,high);sum+=v;}
        float trimmed=(sum-low-high)*(1.f/7);
        guide[i]=trimmed+clamp((lum[i]-trimmed)*.33f,-8.f,8.f);
    }
    Img result=px;
    const float weights[9]={.72f,1,.72f,1,1.25f,1,.72f,1,.72f};
    for(int i=2*w+2;i<n-2*w-2;i++){
        float v[3]={0},total=0;
        float cent=guide[i];
        float ss=.00068f;
        for(int j=0;j<9;j++){
            int a=i+dir[j];
            float d=guide[a]-cent;
            float ex=lum[a]-guide[a];
            float range=1+d*d*ss;
            float ww=weights[j]/(range*range*(1+ex*ex*.00026f));
            for(int k=0;k<3;k++)v[k]+=px[4*a+k]*ww;
            total+=ww;
        }
        for(int k=0;k<3;k++){
            float u=v[k]/total;
            result[i*4+k]=clamp(int(u+.5f+clamp((px[i*4+k]-u)*.15f,-6.f,6.f)),0,255);
        }
    }
    std::copy(result.begin(),result.end(),px.begin());
}
