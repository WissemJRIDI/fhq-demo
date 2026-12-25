import { NextRequest, NextResponse } from 'next/server'

export async function GET(request: NextRequest) {
  try {
    const API_KEY = process.env.WEATHER_API_KEY
    
    if (!API_KEY) {
      console.error('Weather API key not found in environment variables')
      return NextResponse.json(
        { error: 'Weather API key not configured' }, 
        { status: 500 }
      )
    }

    console.log('Attempting to fetch weather data with API key:', API_KEY.substring(0, 8) + '...')

    const response = await fetch(
      `https://api.openweathermap.org/data/2.5/weather?q=Munich,DE&appid=${API_KEY}&units=metric`,
      {
        next: { revalidate: 300 } // Cache for 5 minutes
      }
    )

    console.log('OpenWeatherMap API response status:', response.status)

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ message: 'Unknown error' }))
      console.error('Weather API response error:', response.status, errorData)
      
      return NextResponse.json(
        { 
          error: 'Failed to fetch weather data', 
          details: errorData.message || 'Unknown error',
          status: response.status 
        }, 
        { status: response.status }
      )
    }

    const data = await response.json()
    console.log('Weather data received successfully')
    
    // Transform the data to match our interface
    const weatherData = {
      temperature: Math.round(data.main.temp),
      description: data.weather[0].description,
      icon: data.weather[0].icon,
      humidity: data.main.humidity,
      windSpeed: Math.round(data.wind.speed * 3.6) // Convert m/s to km/h
    }

    return NextResponse.json(weatherData)
  } catch (error) {
    console.error('Error fetching weather:', error)
    return NextResponse.json(
      { error: 'Internal server error' }, 
      { status: 500 }
    )
  }
} 