
import React, { useState } from 'react';
import { MOCK_EMPLOYEE_CREDENTIALS } from '../constants';
import { UserIcon } from './icons/UserIcon';
import { LockIcon } from './icons/LockIcon';
import { UserRole } from '../types';

interface EmployeeLoginProps {
  onLoginSuccess: (username: string, role: UserRole) => void;
  logoUrl: string; // Will be used for the welcome message
}

const EmployeeLogin: React.FC<EmployeeLoginProps> = ({ onLoginSuccess, logoUrl }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    
    const { agent, scheduler, biller, specialists, contratacion, financial } = MOCK_EMPLOYEE_CREDENTIALS;

    const foundSpecialist = specialists.find(spec => spec.username === username && spec.password === password);

    if (username === agent.username && password === agent.password) {
        onLoginSuccess(username, UserRole.Agent);
    } else if (username === scheduler.username && password === scheduler.password) {
        onLoginSuccess(username, UserRole.Scheduler);
    } else if (username === biller.username && password === biller.password) {
        onLoginSuccess(username, UserRole.Biller);
    } else if (foundSpecialist) {
        onLoginSuccess(username, UserRole.Specialist);
    } else if (username === contratacion.username && password === contratacion.password) {
        onLoginSuccess(username, UserRole.Contratacion);
    } else if (username === financial.username && password === financial.password) {
        onLoginSuccess(username, UserRole.Financial);
    } else {
        setError('Usuario o contraseña inválidos.');
    }
  };

  return (
    <div className="flex items-center justify-center min-h-[calc(100vh-200px)] bg-gray-50">
      <div className="relative flex w-full max-w-4xl mx-auto bg-white rounded-2xl shadow-2xl overflow-hidden">
        
        {/* Left Panel */}
        <div className="w-1/2 bg-gradient-to-br from-blue-600 to-brand-blue-700 p-12 text-white relative flex flex-col justify-center">
          <div className="absolute top-0 left-0 w-64 h-64 bg-blue-500/30 rounded-full -translate-x-1/3 -translate-y-1/3"></div>
          <div className="absolute bottom-0 right-0 w-72 h-72 bg-blue-500/30 rounded-full translate-x-1/4 translate-y-1/4"></div>

          <div className="relative z-10">
            <h1 className="text-4xl font-bold tracking-tight">BIENVENIDO</h1>
            <p className="mt-2 text-lg font-light text-blue-100">Fundación Alejandro Londoño</p>
            <p className="mt-6 text-sm text-blue-200 leading-relaxed">
              Ingrese sus credenciales para acceder al sistema de gestión interna.
            </p>
          </div>
        </div>

        {/* Right Panel - Login Form */}
        <div className="w-1/2 p-12">
          <h2 className="text-3xl font-bold text-gray-800">Iniciar Sesión</h2>
          <p className="mt-2 text-sm text-gray-500">Acceso exclusivo para empleados.</p>

          <form className="mt-8 space-y-6" onSubmit={handleLogin}>
            {/* Username Input */}
            <div className="relative">
              <UserIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
              <input
                id="username"
                name="username"
                type="text"
                autoComplete="username"
                required
                className="w-full pl-10 pr-3 py-3 bg-gray-100 border-2 border-transparent rounded-lg text-gray-800 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-brand-blue-600 focus:border-transparent transition uppercase"
                placeholder="Usuario"
                value={username}
                onChange={(e) => setUsername(e.target.value.toUpperCase())}
              />
            </div>
            
            {/* Password Input */}
            <div className="relative">
              <LockIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
              <input
                id="password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
                className="w-full pl-10 pr-16 py-3 bg-gray-100 border-2 border-transparent rounded-lg text-gray-800 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-brand-blue-600 focus:border-transparent transition"
                placeholder="Contraseña"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-brand-blue-600 hover:text-brand-blue-800"
              >
                {showPassword ? 'OCULTAR' : 'MOSTRAR'}
              </button>
            </div>

            {/* Error Message */}
            {error && (
              <div className="text-red-600 text-sm text-center font-medium py-2 bg-red-50 rounded-lg">{error}</div>
            )}
            
            {/* Options */}
            <div className="flex items-center justify-between text-sm">
                <div className="flex items-center">
                    <input id="remember-me" name="remember-me" type="checkbox" className="h-4 w-4 text-brand-blue-600 focus:ring-brand-blue-500 border-gray-300 rounded"/>
                    <label htmlFor="remember-me" className="ml-2 block text-gray-900"> Recordarme </label>
                </div>
                <a href="#" className="font-medium text-brand-blue-600 hover:text-brand-blue-500">¿Olvidó la contraseña?</a>
            </div>

            {/* Submit Button */}
            <div>
              <button
                type="submit"
                className="w-full flex justify-center py-3 px-4 border border-transparent text-sm font-semibold rounded-lg text-white bg-brand-blue-700 hover:bg-brand-blue-800 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-brand-blue-600 transition-transform transform hover:scale-105 duration-300"
              >
                Ingresar
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default EmployeeLogin;